const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')

const root = path.join(__dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')

/** Loads the hook with a fake React whose layout effect runs immediately and keeps its cleanup. */
function loadBackdrop(classes) {
  const cleanups = []
  const fakeReact = { useLayoutEffect(effect) { const cleanup = effect(); cleanups.push(cleanup) } }
  global.document = { documentElement: { classList: {
    add: name => classes.add(name), remove: name => classes.delete(name),
  } } }
  const { outputText } = ts.transpileModule(read('src/lib/page-backdrop.ts'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  })
  const mod = new Module(path.join(root, 'src/lib/page-backdrop.cjs'))
  mod.filename = mod.id
  mod.paths = Module._nodeModulePaths(root)
  const originalLoad = Module._load
  Module._load = (request, ...rest) => request === 'react' ? fakeReact : originalLoad(request, ...rest)
  try { mod._compile(outputText, mod.filename) } finally { Module._load = originalLoad }
  return { ...mod.exports, cleanups }
}

test('club backdrop class is added on mount and removed when the last club screen unmounts', () => {
  const classes = new Set()
  const { useClubBackdrop, CLUB_BACKDROP_CLASS, cleanups } = loadBackdrop(classes)
  useClubBackdrop()
  useClubBackdrop()
  assert.ok(classes.has(CLUB_BACKDROP_CLASS))
  cleanups[0]()
  assert.ok(classes.has(CLUB_BACKDROP_CLASS), 'still held by the second screen')
  cleanups[1]()
  assert.ok(!classes.has(CLUB_BACKDROP_CLASS))
})

test('globals.css paints html and body with the nav colour only under the club class', () => {
  const css = read('src/styles/globals.css')
  const rule = css.match(/html\.club-backdrop,\s*html\.club-backdrop body\s*\{([^}]*)\}/)
  assert.ok(rule, 'club backdrop rule exists')
  assert.match(rule[1], /background-color:\s*rgb\(var\(--color-dark-900\)\)/)
  assert.match(css, /--color-dark-900:\s*18 15 24/, 'dark-900 is #120F18')
  assert.match(css, /\n\s{2}body \{\s*@apply bg-background/, 'default body background is unchanged')
})

test('the club bottom nav owns the backdrop and player/public layouts do not', () => {
  assert.match(read('src/features/club/category-policy/ClubBottomNav.tsx'), /useClubBackdrop\(\)/)
  for (const file of ['src/features/app/layout/AppLayout.tsx', 'src/features/app/layout/components/AppBottomNav.tsx', 'src/features/public/shared/layouts/PublicLayout.tsx']) {
    assert.doesNotMatch(read(file), /useClubBackdrop/, file)
  }
})
