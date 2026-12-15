const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')

// «Gestión del evento» (/club/events/:eventId): until there is a desktop design, every width renders the mobile UI
// (one ⋮ menu built from event-hub-actions.ts, tournament card, category cards with icon buttons, same header title).
const root = path.join(__dirname, '..')
const read = file => fs.readFileSync(path.join(root, file), 'utf8')
const dir = 'src/features/club/events/'

function loadModule(file) {
  const { outputText } = ts.transpileModule(read(file), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  })
  const mod = new Module(path.join(root, file.replace(/\.ts$/, '.cjs')))
  mod.filename = mod.id
  mod.paths = Module._nodeModulePaths(root)
  mod._compile(outputText, mod.filename)
  return mod.exports
}

const { actionsByStatus, hubActions, actionBlock } = loadModule(dir + 'event-hub-actions.ts')
const page = read(dir + 'ClubEventsPage.tsx')
const mobileActions = read(dir + 'MobileEventActions.tsx')
const divisions = read(dir + 'DivisionsSection.tsx')
const shell = read(dir + 'EventShell.tsx')
const registration = read(dir + 'EventRegistrationControls.tsx')
const generation = read(dir + 'TournamentGenerationDialog.tsx')

function between(src, from, to) {
  const start = src.indexOf(from)
  assert.notEqual(start, -1, 'missing ' + from)
  const end = to ? src.indexOf(to, start + from.length) : src.length
  assert.notEqual(end, -1, 'missing ' + to)
  return src.slice(start, end)
}

// Hub scope: loading/summary/menu/cancel dialog of the page, the action sheet and the categories section.
const hubPage = between(page, 'function EventScreen(', 'function Wizard(')
const hubCategories = between(divisions, 'export function DivisionsSection(', 'function CancelDivisionDialog(')
const hubSources = { 'ClubEventsPage.tsx (hub)': hubPage, 'MobileEventActions.tsx': mobileActions, 'DivisionsSection.tsx (hub)': hubCategories, 'TournamentGenerationDialog.tsx': generation }
const DIVERGENT = /(?:^|[\s"'\x60])(?:md|lg|xl|2xl|max-md|max-lg):(?:hidden|block|flex|inline|inline-block|inline-flex|contents|grid)\b|\bhidden\s+(?:md|lg|xl):/

test('the hub has no breakpoint branch that shows or hides different UI', () => {
  for (const [name, src] of Object.entries(hubSources)) {
    const hits = src.split('\n').map((line, i) => [i + 1, line]).filter(([, line]) => DIVERGENT.test(line))
    assert.deepEqual(hits.map(([n, l]) => name + ':' + n + ' ' + l.trim().slice(0, 90)), [])
  }
  assert.doesNotMatch(between(page, 'function EventHub(', 'function CancelDialog('), /matchMedia/)
  assert.doesNotMatch(mobileActions, /matchMedia/)
})

test('one ⋮ menu, shown whenever the status has actions, opens the shared action sheet', () => {
  const hub = between(page, 'function EventHub(', 'function CancelDialog(')
  assert.equal((hub.match(/aria-label="Acciones del evento"/g) ?? []).length, 1)
  assert.match(hub, /!loadError && actionsByStatus\[event\.status\]\.length > 0 && <button/)
  assert.equal((hub.match(/<MobileEventActions\b/g) ?? []).length, 1)
  assert.doesNotMatch(page, /EventActionSheet|desktopSheet|desktopMore|<EventAction\b/)
  assert.doesNotMatch(hub, /isCancellable|cancellable/)
})

test('the sheet is built from actionsByStatus + hubActions with the shared blocks and no inert items', () => {
  assert.match(mobileActions, /actionsByStatus\[event\.status\]\.map\(action => \{\s*const \[actionLabel, description\] = hubActions\[action\]/)
  assert.match(mobileActions, /actionBlock\(action, categoryCount, inactive\)/)
  assert.doesNotMatch(page, /Requiere al menos una categoría|Nombre, sede y fechas/)
  assert.equal(hubActions.edit[1], 'Nombre, sede, fechas y precio')
  for (const status of Object.keys(actionsByStatus)) {
    for (const action of actionsByStatus[status]) assert.ok(hubActions[action], status + ': unknown action ' + action)
  }
  // Publicar is real (runs publish) and blocked without categories by actionBlock, not by an item without handler.
  assert.ok(actionsByStatus.DRAFT.includes('publish'))
  assert.equal(actionBlock('publish', 0, false), 'Requiere al menos una categoría')
  assert.equal(actionBlock('publish', 1, false), undefined)
  assert.match(mobileActions, /action === 'open' \|\| action === 'publish'/)
})

test('every status exposes the same actions at every width (single source: actionsByStatus)', () => {
  const expected = {
    DRAFT: ['open', 'publish', 'edit', 'window', 'cancel'],
    PUBLISHED: ['open', 'edit', 'window', 'unpublish', 'copy', 'public'],
    INSCRIPTION_OPEN: ['close', 'window', 'copy', 'public', 'cancel'],
    INSCRIPTION_CLOSED: ['generate', 'manage', 'copy', 'public'],
    IN_PROGRESS: ['copy', 'public'],
    FINISHED: ['history', 'copy', 'public'],
    CANCELLED: [],
  }
  assert.deepEqual(JSON.parse(JSON.stringify(actionsByStatus)), expected)
  // The sheet is the only place that renders them: no second list of actions, no inline controls, no footer on the hub.
  assert.doesNotMatch(page, /<EventRegistrationControls\b|\bEventRegistrationControls[ ,}]/)
  assert.doesNotMatch(registration, /export function EventRegistrationControls/)
  const shellCall = between(between(page, 'function EventHub(', 'function CancelDialog('), 'return <Shell', '{loadError}')
  assert.doesNotMatch(shellCall, /footer=/)
  assert.doesNotMatch(page, /Generar torneo/)
})

test('same card, same categories and same header title at every width', () => {
  const summary = between(page, 'function HubSummary(', 'function EventHub(')
  assert.match(summary, /<TournamentCard detail clubHub/)
  assert.doesNotMatch(summary, /hubPin|hubDate|hubPrice|<article/)
  assert.doesNotMatch(divisions, /CardActions|CardAction\b/)
  assert.doesNotMatch(hubCategories, /\bdesktop\b/)
  assert.match(hubCategories, /categoryOccupancy\(division, event\.status\)/)
  assert.match(hubCategories, /aria-label=\{'Editar ' \+ title\}/)
  assert.match(hubCategories, /aria-label=\{'Cancelar categoría ' \+ title\}/)
  assert.match(hubCategories, /categoryHint\[event\.status\]/)
  assert.doesNotMatch(shell, /mobileTitle/)
  const hub = between(page, 'function EventHub(', 'function CancelDialog(')
  assert.match(hub, /<Shell title="Gestión del evento"/)
  assert.doesNotMatch(hub, /title=\{[^}]*event\.name/)
})

test('the «Generar zonas y cruces» dialog opened from the sheet has one copy at every width', () => {
  assert.doesNotMatch(generation, /Generar torneo|Se crearán zonas, partidos y cuadro eliminatorio/)
  assert.match(generation, /Generar zonas y cruces/)
  assert.match(generation, /Se crearán las zonas y los cruces de cada categoría\./)
})

test('the action sheet is centered with the width the screen already uses', () => {
  const sheet = between(mobileActions, '<dialog ref={sheet}', '>\n')
  assert.match(sheet, /mx-auto/)
  assert.match(sheet, /max-w-xl/)
  assert.match(shell, /mx-auto flex max-w-xl flex-col/)
})
