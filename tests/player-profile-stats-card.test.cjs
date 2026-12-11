const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')

const source = readFileSync(path.join(__dirname, '..', 'src/features/app/player-profile/ProfilePage.tsx'), 'utf8')
const profileView = source.slice(source.indexOf('export function PlayerProfilePage'), source.indexOf('export function PlayerHistoryPage'))

// Figma 3397:25570 / 3705:27099: one dark #120F18 card holds both global stats.
const section = profileView.match(/<section[^>]*aria-labelledby="global-performance"[^>]*>[\s\S]*?<\/section>/)?.[0] ?? ''

test('global stats live in a single dark card titled «Rendimiento global · Histórico»', () => {
  assert.ok(section, 'missing <section aria-labelledby="global-performance">')
  assert.match(section.split('\n')[0], /\bbg-dark-900\b/)
  assert.match(section.split('\n')[0], /\brounded-2xl\b/)
  assert.match(section.split('\n')[0], /\bp-5\b/)
  assert.match(section, /<h2 id="global-performance"[^>]*>Rendimiento global · Histórico<\/h2>/)
  assert.equal((section.match(/<dl\b/g) ?? []).length, 1)
  assert.doesNotMatch(section, /bg-surface|border-\[#e7e7e8\]/, 'stats must not be white cards')
})

test('«Partidos jugados» and «Partidos ganados» use lime 36px numbers and #FEFEFE labels', () => {
  assert.match(section, /label: 'Partidos jugados', count: data\.stats\.matchesPlayed/)
  assert.match(section, /label: 'Partidos ganados', count: data\.stats\.matchesWon/)
  const dd = section.match(/<dd className="([^"]*)"/)?.[1] ?? ''
  assert.match(dd, /\btext-primary-500\b/)
  assert.match(dd, /\btext-4xl\b/)
  assert.doesNotMatch(dd, /text-dark-900|text-2xl/)
  const dt = section.match(/<dt className="([^"]*)"/)?.[1] ?? ''
  assert.match(dt, /text-\[#fefefe\]/i)
  assert.match(dt, /\btext-xs\b/)
  // a 0 count must still render (no `count || ''`, no hidden empty state)
  assert.match(section, /<span className="min-w-0">\{count\}<\/span>/)
})

test('lime text only appears on the dark card, never on white', () => {
  const limeLines = source.split('\n').filter(line => /text-primary-500|text-\[#c9cf38\]/i.test(line))
  assert.ok(limeLines.length > 0)
  const darkCard = section.split('\n').join(' ')
  for (const line of limeLines) assert.ok(darkCard.includes(line.trim()), 'lime text outside dark card: ' + line.trim())
})

test('«Campeón» badge is green #196E2A on #FAFAEB; other results stay olive', () => {
  assert.match(source, /resultBadge\[item\.result\]/)
  assert.match(source, /resultBadge: Record<Result, string>/)
  const map = source.match(/resultBadge: Record<Result, string> = \{([\s\S]*?)\n\}/)?.[1] ?? ''
  assert.match(map, /CHAMPION: 'text-\[#196e2a\]'/i)
  for (const key of ['FINALIST', 'SEMIFINAL', 'QUARTERFINAL', 'UNAVAILABLE']) {
    assert.match(map, new RegExp(key + ": 'text-\\[#(626700|787c00)\\]'", 'i'))
  }
  const badge = profileView.match(/<span className=\{?[^\n]*resultBadge[^\n]*\n?/)?.[0] ?? ''
  assert.match(badge, /bg-\[#fafaeb\]/i)
  assert.match(badge, /\brounded-full\b/)
  assert.match(badge, /\bpx-2\.5\b/)
  assert.match(badge, /\bpy-1\b/)
})
