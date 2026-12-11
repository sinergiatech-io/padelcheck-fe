const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync, readdirSync, statSync } = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')

// All dark (#120F18) top bars of the app shell share one height (56px = h-14) and one background (#120F18 / bg-dark-900).
const DARK_BG = /bg-dark-900|bg-\[#120f18\]/i
const OTHER_DARK_BG = /bg-\[#100e16\]/i
const HEIGHT_OVERRIDE = /(?<![\w-])(?:md:|lg:|sm:)?(?:min-h|h)-(?:10|11|12|13|15|16|20)\b|(?<![\w-])(?:py|pt|pb)-[\d.]+/

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (full.endsWith('.tsx')) out.push(full)
  }
  return out
}

function lineOf(src, index) {
  return src.slice(0, index).split('\n').length
}

// Returns [{ file, line, tag, classes, inner }] for every <header ...> ... in src.
function headers(src) {
  const found = []
  const re = /<header\b([^>]*)>/g
  let m
  while ((m = re.exec(src))) {
    const attrs = m[1]
    const cls = attrs.match(/className=(?:"([^"]*)"|\{`([^`]*)`\}|\{cn\(([\s\S]*?)\)\})/)
    const classes = cls ? (cls[1] ?? cls[2] ?? cls[3] ?? '') : ''
    const end = src.indexOf('</header>', m.index)
    const inner = end === -1 ? '' : src.slice(m.index + m[0].length, end)
    found.push({ line: lineOf(src, m.index), classes, inner })
  }
  return found
}

const files = walk(path.join(root, 'src'))
  .map(f => path.relative(root, f))
  // Marketing site header (landing/pricing) has its own desktop design (h-20); not an app top bar.
  .filter(f => !f.endsWith('public/shared/components/PublicHeader.tsx'))

function darkHeaders() {
  const list = []
  for (const file of files) {
    const src = read(file)
    for (const h of headers(src)) {
      const own = h.classes
      // A header without its own background inherits it from the nearest preceding container (e.g. framing dialog).
      const lines = src.split('\n')
      const inherited = lines.slice(Math.max(0, h.line - 3), h.line - 1).join('\n')
      const parentDark = !/bg-/.test(own) && /bg-\[#100e16\]|bg-dark-900|bg-\[#120f18\]/i.test(inherited)
      if (DARK_BG.test(own) || OTHER_DARK_BG.test(own) || parentDark) list.push({ file, ...h, inherited: parentDark ? inherited : '' })
    }
  }
  return list
}

test('AppTopbar mide 56px (h-14) en todas las rutas, sin overrides h-12/h-11 por sección', () => {
  const src = read('src/features/app/layout/components/AppTopbar.tsx')
  const header = src.match(/<header[\s\S]*?>\s*<div/)[0]
  assert.match(header, /(?<![\w-])h-14\b/)
  assert.doesNotMatch(header, /(?<![\w-])h-1[0-35-9]\b/)
  assert.doesNotMatch(header, /(?<![\w-])min-h-/)
  assert.match(header, /bg-dark-900/)
})

test('todos los headers oscuros de la app usan exactamente h-14 (56px)', () => {
  const problems = []
  for (const h of darkHeaders()) {
    const firstChild = h.inner.match(/<(?:div|h1)\b[^>]*className="([^"]*)"/)
    const childClasses = firstChild ? firstChild[1] : ''
    const own = h.classes.replace(/pt-\[env\(safe-area-inset-top\)\]/g, '')
    const heightSource = /(?<![\w-])(?:min-h|h)-/.test(own) ? own : childClasses
    const where = `${h.file}:${h.line}`
    if (!/(?<![\w-])h-14\b/.test(heightSource)) problems.push(`${where} no usa h-14 → "${heightSource.trim().slice(0, 120)}"`)
    if (/(?<![\w-])min-h-14\b/.test(heightSource)) problems.push(`${where} usa min-h-14 (puede crecer)`)
    if (HEIGHT_OVERRIDE.test(heightSource.replace(/(?<![\w-])h-14\b/g, ''))) problems.push(`${where} tiene override de alto → "${heightSource.trim().slice(0, 120)}"`)
  }
  assert.deepEqual(problems, [])
})

test('todos los headers oscuros usan el fondo #120F18 (bg-dark-900 o bg-[#120f18]), nunca #100e16', () => {
  const problems = []
  for (const h of darkHeaders()) {
    if (OTHER_DARK_BG.test(h.classes) || OTHER_DARK_BG.test(h.inherited)) problems.push(`${h.file}:${h.line} usa bg-[#100e16]`)
  }
  assert.deepEqual(problems, [])
})

test('el inventario cubre los headers oscuros conocidos', () => {
  const list = darkHeaders().map(h => h.file)
  for (const expected of [
    'src/features/app/layout/components/AppTopbar.tsx',
    'src/features/app/player-profile/ProfilePage.tsx',
    'src/features/ranking/ranking-ui.tsx',
    'src/features/club/events/EventShell.tsx',
    'src/features/club/profile/ClubInfoPage.tsx',
    'src/features/club/venues/ClubVenuesPage.tsx',
    'src/features/app/dashboard/pages/ClubDashboardAccessPage.tsx',
    'src/features/public-tournaments/PublicTournamentsPage.tsx',
  ]) assert.ok(list.includes(expected), `falta ${expected} en el inventario`)
})
