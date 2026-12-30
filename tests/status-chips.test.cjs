const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync, existsSync } = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const root = path.join(__dirname, '..')
const src = f => readFileSync(path.join(root, f), 'utf8')

function resolveFile(base) {
  for (const ext of ['', '.ts', '.tsx']) {
    try { if (require('node:fs').statSync(base + ext).isFile()) return base + ext } catch { /* siguiente extensión */ }
  }
  throw new Error('missing ' + base)
}

/** Compila un fuente TS/TSX a CommonJS resolviendo el alias @/ (mismo enfoque que event-date-field). */
function load(file, cache = new Map()) {
  file = resolveFile(path.join(root, file.replace(/\.(tsx?|cjs)$/, ''))).slice(root.length + 1)
  if (cache.has(file)) return cache.get(file).exports
  const { outputText } = ts.transpileModule(readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
  })
  const mod = new Module(path.join(root, file))
  mod.filename = mod.id
  mod.paths = Module._nodeModulePaths(root)
  cache.set(file, mod)
  const originalLoad = Module._load
  Module._load = (request, ...rest) => {
    if (request.startsWith('@/')) return load('src/' + request.slice(2), cache)
    if (request.startsWith('.')) return load(path.relative(root, path.resolve(path.dirname(path.join(root, file)), request)), cache)
    return originalLoad(request, ...rest)
  }
  try { mod._compile(outputText, mod.filename) } finally { Module._load = originalLoad }
  return mod.exports
}
global.React = React

const STATUSES = ['DRAFT', 'PUBLISHED', 'INSCRIPTION_OPEN', 'INSCRIPTION_CLOSED', 'IN_PROGRESS', 'FINISHED', 'CANCELLED']
// Paleta del detalle (KAN-58) + Borrador y Cancelado del hub del club.
const EXPECTED = {
  DRAFT: ['Borrador', 'bg-[#adadad]'],
  PUBLISHED: ['Publicado', 'bg-[#b5ebcd]'],
  INSCRIPTION_OPEN: ['Inscripciones abiertas', 'bg-primary-500'],
  INSCRIPTION_CLOSED: ['Inscripciones cerradas', 'bg-[#f7ad36]'],
  IN_PROGRESS: ['Torneo en curso', 'bg-[#6298f8]'],
  FINISHED: ['Finalizado', 'bg-[#e0dfe0]'],
  CANCELLED: ['Cancelado', 'bg-[#f56868]'],
}
const BG = /\bbg-(?:\[[^\]]+\]|[a-z]+(?:-[a-z0-9]+)*)(?![\w-])/g

function chipOf(html) {
  const open = /<(?:div|span)\b[^>]*class="([^"]*)"[^>]*>([^<]*)</.exec(html)
  assert.ok(open, 'chip renderizado')
  return { label: open[2].trim(), bg: (open[1].match(BG) || []).filter(c => c !== 'bg-transparent') }
}

const SHARED = 'src/features/app/events/event-status-chip.ts'

test('existe una única fuente compartida de chips de estado', () => {
  assert.ok(existsSync(path.join(root, SHARED)), SHARED + ' debe existir')
})

test('la fuente compartida usa la paleta del detalle y un texto por estado', () => {
  const { getEventStatusChip } = load(SHARED)
  for (const s of STATUSES) {
    const chip = getEventStatusChip(s)
    assert.equal(chip.label, EXPECTED[s][0], s)
    assert.ok(chip.className.split(/\s+/).includes(EXPECTED[s][1]), s + ' ' + chip.className)
    assert.ok(chip.className.includes('text-dark-900'), s + ' texto oscuro')
  }
  assert.equal(getEventStatusChip('IN_PROGRESS').className.includes('bg-[#6298f8]'), true, 'En curso azul')
  assert.equal(getEventStatusChip('FINISHED').className.includes('bg-[#e0dfe0]'), true, 'Finalizado gris')
})

// Consumidores que renderizan EventStatusBadge: listados de jugador y público, Mis torneos, resultados oficiales,
// y detalles de jugador, público y hub del club (EventCard con detail / clubHub).
test('EventStatusBadge da el mismo texto y color en listados y detalles, para cada estado', () => {
  const { EventStatusBadge } = load('src/features/app/events/components/EventStatusBadge.tsx')
  const contexts = [
    ['listado', { className: 'rounded-lg px-2 py-1 text-caption font-normal' }],
    ['detalle', { className: 'rounded-[8px] px-2 py-[3px] text-[12px] font-normal leading-4', detail: true }],
    ['hub del club', { className: 'rounded-[8px] px-2 py-[3px] text-[12px] font-normal leading-4', detail: true, clubHub: true }],
    ['Mis torneos / resultados', { className: 'ml-2 shrink-0 rounded-lg px-2 py-1' }],
  ]
  for (const s of STATUSES) {
    const seen = contexts.map(([name, props]) => [name, chipOf(renderToStaticMarkup(React.createElement(EventStatusBadge, { status: s, ...props })))])
    for (const [name, chip] of seen) {
      assert.equal(chip.label, EXPECTED[s][0], s + ' ' + name)
      assert.deepEqual(chip.bg, [EXPECTED[s][1]], s + ' ' + name + ' ' + chip.bg)
    }
  }
})

test('los consumidores de EventStatusBadge no eligen color ni texto por contexto', () => {
  const badge = src('src/features/app/events/components/EventStatusBadge.tsx')
  assert.match(badge, /getEventStatusChip/)
  assert.doesNotMatch(badge, /detailStyles|clubHub|variant:/)
  const card = src('src/features/app/events/components/EventCard.tsx')
  assert.match(card, /<EventStatusBadge status=\{event\.status\}/)
  for (const f of ['src/features/app/my-tournaments/components/MyTournamentCard.tsx', 'src/features/app/player-profile/ProfilePage.tsx']) {
    assert.match(src(f), /<EventStatusBadge status=/, f)
  }
  // Listados y detalles que usan EventCard
  for (const f of ['src/features/app/events/pages/EventsListPage.tsx', 'src/features/app/events/pages/EventDetailPage.tsx',
    'src/features/public-tournaments/PublicTournamentsPage.tsx', 'src/features/club/events/ClubEventsPage.tsx']) {
    assert.match(src(f), /EventCard/, f)
  }
})

test('el listado de Eventos del club usa la fuente compartida y no su mapeo propio', () => {
  const page = src('src/features/club/events/ClubEventsPage.tsx')
  assert.match(page, /getEventStatusChip\(event\.status\)/)
  assert.doesNotMatch(page, /INSCRIPTION_OPEN' \? 'bg-\[#c9cf38\]' : 'bg-\[#dedde0\]'/)
  const { getEventStatusChip } = load(SHARED)
  for (const s of STATUSES) assert.equal(getEventStatusChip(s).label, EXPECTED[s][0])
})

test('los textos de estado que no son chips también dicen «Torneo en curso»', () => {
  const { statusLabels } = load('src/features/club/events/event-model.ts')
  for (const s of STATUSES) assert.equal(statusLabels[s], EXPECTED[s][0], s)
})
