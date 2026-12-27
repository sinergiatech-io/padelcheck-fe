// Run against a local Wrangler Pages server with PAGES_TEST_ORIGIN=http://127.0.0.1:8788
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { buildSync } = require('esbuild')

const directory = process.env.PAGES_TEST_DIST || 'dist'
const origin = process.env.PAGES_TEST_ORIGIN
const read = file => readFileSync(join(directory, file), 'utf8')

test('Pages rules keep valid nested routes without accepting the React fallback', () => {
  const { outputFiles } = buildSync({ entryPoints: ['pages-routes.ts'], format: 'cjs', write: false })
  const mod = {}
  require('node:vm').runInNewContext(outputFiles[0].text, { module: mod, require })
  const jsx = '<Route><Route path="/"/><Route path="/pricing"/><Route path={ROUTES.app}>' +
    '<Route path="players/:id"/><Route path="settings"/></Route><Route path="*"/></Route>'
  const build = production => mod.exports.pagesRewrites(jsx, { app: '/app' }, production)
  const rules = build(true).trim().split('\n')
  assert.ok(rules.includes('/app/players/:id /_app 200'))
  assert.ok(rules.includes('/app/settings/ /_app 200'))
  assert.ok(rules.indexOf('/app/settings /_app 200') < rules.indexOf('/app/players/:id /_app 200'))
  assert.ok(!rules.some(line => line.startsWith('*') || line.startsWith('/pricing')))
  assert.match(build(false), /^\/pricing \/_app 200$/m)
})

test('Pages serves real errors and preserves valid deep links', { skip: !origin }, async () => {
  const get = path => fetch(new URL(path, origin), { redirect: 'manual' })
  for (const path of ['/missing?x=1', '/app/unknown', '/pricing/bad', '/clubs/abc/unknown', '/assets/missing.js']) {
    const response = await get(path)
    assert.equal(response.status, 404, path)
    const body = await response.text()
    assert.match(body, /noindex/)
    assert.match(body, /No encontramos esta página/)
    assert.doesNotMatch(body, /rel="canonical"/)
  }
  const paths = read('_redirects').split('\n').filter(line => line.endsWith(' /_app 200'))
    .map(line => line.split(' ')[0].replace(/:\w+/g, '123').replace('*', 'details/edit'))
  for (const path of ['/', '/pricing', '/login?next=1', '/tournaments/42/divisions/2', '/app/settings', ...paths]) {
    const response = await get(path)
    assert.equal(response.status, 200, path)
    assert.match(await response.text(), /id="root"/, path)
  }
})
