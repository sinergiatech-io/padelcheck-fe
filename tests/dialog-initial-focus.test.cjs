const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync, readdirSync, statSync } = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')

const root = path.join(__dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')

test('player signup mounts the Google dialog outside the email signup form', () => {
  // KAN-292 moved Google signup to the method choice screen (RegistrationMethod), which PlayerRegisterPage renders.
  const file = 'src/features/auth/components/RegistrationMethod.tsx'
  const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.ESNext, true, ts.ScriptKind.TSX)
  let googleEntry
  function visit(node) {
    if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(source) === 'GoogleEntry') {
      googleEntry = node
    }
    ts.forEachChild(node, visit)
  }
  visit(source)

  assert.ok(googleEntry, 'Google signup is present')
  for (let parent = googleEntry.parent; parent; parent = parent.parent) {
    if (ts.isJsxElement(parent)) {
      assert.notEqual(parent.openingElement.tagName.getText(source), 'form')
    }
  }
  assert.doesNotMatch(read(file), /<form[\s>]/)

  const page = 'src/features/auth/pages/PlayerRegisterPage.tsx'
  assert.match(read(page), /<RegistrationMethod\b/)
  assert.doesNotMatch(read(page), /<GoogleEntry\b/)
})

function loadModalDialog() {
  const source = read('src/lib/modal-dialog.ts')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  })
  const mod = new Module(path.join(root, 'src/lib/modal-dialog.cjs'))
  mod.filename = mod.id
  mod.paths = Module._nodeModulePaths(root)
  mod._compile(outputText, mod.filename)
  return mod.exports
}

/** Minimal fake of the native dialog behavior that matters here: showModal() focuses the first control. */
function fakeDialog({ labelledBy = 'title', withHeading = true } = {}) {
  const log = []
  const makeNode = name => ({
    name, attributes: new Map(), style: {},
    hasAttribute(key) { return this.attributes.has(key) },
    setAttribute(key, value) { this.attributes.set(key, value) },
    focus(options) { state.focused = this; log.push(['focus', name, options]) },
  })
  const state = { focused: null }
  const heading = makeNode('heading')
  const firstButton = makeNode('first-button')
  const dialog = makeNode('dialog')
  dialog.open = false
  dialog.getAttribute = key => (key === 'aria-labelledby' ? labelledBy : null)
  dialog.contains = node => withHeading && node === heading
  dialog.ownerDocument = { getElementById: id => (id === 'title' && withHeading ? heading : null) }
  dialog.showModal = () => {
    assert.equal(dialog.open, false, 'showModal on an open dialog throws in browsers')
    dialog.open = true
    firstButton.focus()
  }
  return { dialog, heading, firstButton, state, log }
}

test('openModalDialog leaves the initial focus on the title, not on the first control', () => {
  const { openModalDialog } = loadModalDialog()
  const { dialog, heading, state } = fakeDialog()
  openModalDialog(dialog)
  assert.equal(dialog.open, true)
  assert.equal(state.focused, heading)
  assert.equal(heading.attributes.get('tabindex'), '-1')
  assert.equal(heading.style.outline, 'none')
})

test('focusing the title before showModal would lose to the first control (order regression)', () => {
  const { focusDialogInitialTarget } = loadModalDialog()
  const { dialog, firstButton, state } = fakeDialog()
  focusDialogInitialTarget(dialog)
  dialog.showModal()
  assert.equal(state.focused, firstButton)
})

test('falls back to the dialog itself when there is no labelled heading', () => {
  const { openModalDialog } = loadModalDialog()
  const { dialog, state } = fakeDialog({ labelledBy: null, withHeading: false })
  openModalDialog(dialog)
  assert.equal(state.focused, dialog)
  assert.equal(dialog.attributes.get('tabindex'), '-1')
})

test('keeps an existing tabindex and never scrolls when focusing', () => {
  const { openModalDialog } = loadModalDialog()
  const { dialog, heading, log } = fakeDialog()
  heading.setAttribute('tabindex', '-1')
  openModalDialog(dialog)
  assert.equal(heading.attributes.get('tabindex'), '-1')
  assert.deepEqual(log.at(-1), ['focus', 'heading', { preventScroll: true }])
})

test('openModalDialog ignores missing or already open dialogs', () => {
  const { openModalDialog } = loadModalDialog()
  assert.doesNotThrow(() => openModalDialog(null))
  const { dialog } = fakeDialog()
  dialog.open = true
  assert.doesNotThrow(() => openModalDialog(dialog))
})

test('the shared helper does not touch the global Button focus ring', () => {
  assert.match(read('src/components/ui/button.tsx'), /focus-visible:ring-2 focus-visible:ring-primary-500\/40/)
})

test('ClubBottomNav extends the dark bar into the bottom safe area and keeps a 64px icon row', () => {
  const nav = read('src/features/club/category-policy/ClubBottomNav.tsx')
  assert.match(nav, /<nav [^>]*className="[^"]*bg-dark-900[^"]*pb-\[env\(safe-area-inset-bottom\)\]/)
  assert.doesNotMatch(nav, /<nav [^>]*className="[^"]*\bh-16\b/)
  assert.match(nav, /<div className="[^"]*\bh-16\b[^"]*"/)
})

test('index.html keeps viewport-fit=cover so env(safe-area-inset-bottom) is not zero', () => {
  assert.match(read('index.html'), /<meta name="viewport"[^>]*viewport-fit=cover/)
})

function sourceFiles(dir) {
  return readdirSync(dir).flatMap(name => {
    const file = path.join(dir, name)
    return statSync(file).isDirectory() ? sourceFiles(file) : /\.tsx?$/.test(name) ? [file] : []
  })
}

test('club dialogs open through the shared helper; only the documented exceptions call showModal directly', () => {
  const direct = sourceFiles(path.join(root, 'src'))
    .filter(file => /\.showModal\(\)/.test(readFileSync(file, 'utf8')))
    .map(file => path.relative(root, file).split(path.sep).join('/'))
    .sort()
  assert.deepEqual(direct, [
    'src/features/app/events/components/EnrollmentModal.tsx',
    'src/features/app/player-profile/ProfileForms.tsx',
    'src/features/auth/components/GoogleJourney.tsx',
    'src/features/club/events/DivisionRegistration.tsx',
    'src/lib/modal-dialog.ts',
  ])
  assert.match(read('src/features/club/events/MobileEventActions.tsx'), /openModalDialog\(element\)/)
})
