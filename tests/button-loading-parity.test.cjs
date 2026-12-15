const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const RESPONSIVE = /(?:^|[\s'"`])(?:sm|md|lg|xl|2xl|max-sm|max-md|max-lg):[\w\[\]\-:/.]+/

function sources(dir) {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = path.join(dir, entry.name)
    if (entry.isDirectory()) return sources(rel)
    return /\.(tsx?|jsx?)$/.test(entry.name) ? [rel] : []
  })
}

test('loading content has no responsive variants: the spinner replaces the label at every width', () => {
  const src = read('src/components/ui/button-loading-content.tsx')
  assert.doesNotMatch(src, RESPONSIVE, 'button-loading-content.tsx must not use sm:/md:/lg: variants')
  assert.match(src, /loading && 'invisible'/, 'the label is hidden (keeping its geometry) while loading, with no breakpoint exception')
  assert.match(src, /<img[\s\S]*animate-spin/, 'the spinner is rendered while loading')
})

test('the spinner is never hidden by a breakpoint class', () => {
  const src = read('src/components/ui/button-loading-content.tsx')
  assert.doesNotMatch(src, /\bmd:hidden\b|\bmd:visible\b/)
})

test('Button no longer has a mobile-only loading mode', () => {
  assert.doesNotMatch(read('src/components/ui/button.tsx'), /loadingMobileOnly|mobileOnly/)
  assert.doesNotMatch(read('src/components/ui/button-loading-content.tsx'), /mobileOnly/)
})

test('no screen opts into or out of a mobile-only spinner', () => {
  const offenders = sources('src').filter((file) => /loadingMobileOnly|mobileOnly/.test(read(file)))
  assert.deepEqual(offenders, [])
})

test('Button keeps disabled and aria-busy while loading', () => {
  const src = read('src/components/ui/button.tsx')
  assert.match(src, /disabled=\{disabled \|\| loading\}/)
  assert.match(src, /aria-busy=\{loading \|\| props\['aria-busy'\]\}/)
})
