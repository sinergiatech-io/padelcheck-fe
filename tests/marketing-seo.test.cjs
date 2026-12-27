const test = require('node:test')
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')

const { outputFiles } = buildSync({
  entryPoints: ['src/lib/marketing-seo.ts'],
  format: 'cjs',
  write: false,
})
const catalog = {}
require('node:vm').runInNewContext(outputFiles[0].text, { module: catalog, URL })
const { pageHead, siteOrigin, marketingPages } = catalog.exports

test('marketing routes expose their own canonical, social metadata and description', () => {
  for (const [path, page] of Object.entries(marketingPages)) {
    const html = pageHead(path)
    const url = siteOrigin + path
    for (const attribute of [
      `rel="canonical" href="${url}"`,
      `name="description" content="${page.description}"`,
      `property="og:title" content="${page.title}"`,
      `property="og:url" content="${url}"`,
      `property="og:description" content="${page.description}"`,
    ]) assert.ok(html.includes(attribute), attribute)
    assert.equal(html.includes('application/ld+json'), path === '/')
    assert.equal(html.match(/<(meta|link|script) /g).length, html.match(/data-marketing-seo/g).length)
  }
})

test('normalize trailing slashes and leave application routes free of marketing tags', () => {
  assert.equal(pageHead('/pricing/'), pageHead('/pricing'))
  for (const path of ['/login', '/register/club', '/tournaments', '/unknown']) {
    assert.equal(pageHead(path), '')
  }
})
