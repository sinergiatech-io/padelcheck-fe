const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync, readdirSync, statSync, existsSync } = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const root = path.join(__dirname, '..')

/** Compiles a TS/TSX source file of the app to CommonJS, resolving the `@/` alias. */
function load(file, cache = new Map()) {
  if (cache.has(file)) return cache.get(file).exports
  const { outputText } = ts.transpileModule(readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true },
  })
  const mod = new Module(path.join(root, file))
  mod.filename = mod.id
  mod.paths = Module._nodeModulePaths(root)
  cache.set(file, mod)
  const originalLoad = Module._load
  Module._load = (request, ...rest) => request.startsWith('@/') ? load('src/' + request.slice(2) + '.ts', cache) : originalLoad(request, ...rest)
  try { mod._compile(outputText, mod.filename) } finally { Module._load = originalLoad }
  return mod.exports
}

const { Input } = load('src/components/ui/input.tsx')
const render = (component, props, children) => renderToStaticMarkup(React.createElement(component, props, children))

// Same classes the "Reprogramar partido" modal passes to its fields.
const callerClass = 'h-[42px] w-full rounded-lg border border-[#d5d5d5] bg-white px-2.5 text-[#120f18]'

for (const [type, icon] of [['date', 'calendar'], ['datetime-local', 'calendar'], ['time', 'clock']]) {
  test(`Input type=${type} shows the app ${icon} icon on the right and keeps the native picker tappable`, () => {
    const html = render(Input, { type, className: callerClass })
    assert.match(html, /^<span[^>]*data-slot="temporal-input"[^>]*class="[^"]*\brelative\b/, 'wrapped in a relative box')
    const inputClass = /<input\b[^>]*class="([^"]*)"/.exec(html)[1].split(/\s+/)
    for (const c of ['app-temporal-icon-input', 'pr-9', 'appearance-none', 'event-date-input', 'box-border'])
      assert.ok(inputClass.includes(c) || inputClass.includes('!' + c), `input keeps ${c}`)
    assert.ok(inputClass.includes('!pr-9'), 'right padding for the icon is important, so caller px-* cannot override it')
    const iconTag = /<span[^>]*data-slot="temporal-icon"[^>]*>/.exec(html)
    assert.ok(iconTag, 'renders the app icon')
    assert.match(iconTag[0], /pointer-events-none/)
    assert.match(iconTag[0], /right-3/)
    assert.match(html, /stroke="#6B7280"/, 'icon uses the card gray #6B7280')
    // calendar has the header line M1.99854 6.66211; clock is a circle.
    if (icon === 'clock') assert.ok(html.includes('M14.6577 7.99462') && !html.includes('M1.99854 6.66211'))
    else assert.ok(html.includes('M1.99854 6.66211'))
  })
}

test('non-temporal inputs are not wrapped and get no icon', () => {
  for (const type of [undefined, 'text', 'email', 'password', 'number', 'search']) {
    const html = render(Input, { type })
    assert.match(html, /^<input\b/)
    assert.ok(!html.includes('temporal-icon') && !html.includes('pr-9'))
  }
})

test('globals.css stretches the transparent native picker indicator over the whole date/time field', () => {
  const css = readFileSync(path.join(root, 'src/styles/globals.css'), 'utf8')
  const rule = /\.app-temporal-icon-input::-webkit-calendar-picker-indicator\s*\{([^}]*)\}/.exec(css)
  assert.ok(rule, 'indicator rule exists')
  for (const decl of [/position:\s*absolute/, /inset:\s*0/, /width:\s*100%/, /height:\s*100%/, /opacity:\s*0/])
    assert.match(rule[1], decl)
  assert.match(css, /\.event-date-input::-webkit-date-and-time-value/, 'keeps the iOS fix from PR #64')
})

test('NativeSelect hides the native arrow and shows the app chevron on the right', () => {
  const file = 'src/components/ui/native-select.tsx'
  assert.ok(existsSync(path.join(root, file)), 'shared NativeSelect exists')
  const { NativeSelect } = load(file)
  const html = render(NativeSelect, { className: callerClass, 'aria-label': 'Sede' }, React.createElement('option', { value: 'v1' }, 'La Florida'))
  assert.match(html, /^<span[^>]*data-slot="native-select"[^>]*class="[^"]*\brelative\b/)
  const select = /<select\b[^>]*>/.exec(html)[0]
  const classes = /class="([^"]*)"/.exec(select)[1].split(/\s+/)
  assert.ok(classes.includes('appearance-none'), 'native arrow hidden')
  assert.ok(classes.some(c => c === 'pr-9' || c === '!pr-9'), 'room for the chevron')
  assert.ok(classes.includes('h-[42px]') && classes.includes('rounded-lg'), 'caller size/border classes kept')
  assert.ok(classes.includes('w-full'), 'select fills its box')
  const wrapper = /^<span[^>]*class="([^"]*)"/.exec(html)[1].split(/\s+/)
  // The box must size like the original <select>: shrink-to-fit in normal flow (e.g. "Modo de cierre"), so the
  // chevron stays at the right edge of the select instead of the full row.
  assert.ok(wrapper.includes('inline-block') && wrapper.includes('justify-self-start'), 'wrapper shrinks to the select unless it is w-full')
  assert.ok(wrapper.some(c => c.startsWith('has-[') && c.endsWith(':block')), 'wrapper fills the row for w-full selects')
  assert.match(select, /aria-label="Sede"/, 'props reach the select')
  assert.match(html, /<option value="v1">La Florida<\/option>/)
  const icon = /<span[^>]*data-slot="native-select-icon"[^>]*>/.exec(html)
  assert.ok(icon, 'renders the app chevron')
  assert.match(icon[0], /pointer-events-none/)
  assert.match(html, /M4\.9958 7\.49371L9\.99161 12\.4895/, 'fixture chevron path')
  assert.match(html, /stroke="#6B7280"/)
})

test('no raw <select> left in src outside the shared NativeSelect', () => {
  const offenders = []
  const walk = dir => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (/\.(tsx|ts|jsx|js)$/.test(name) && !full.endsWith(path.join('components', 'ui', 'native-select.tsx'))) {
        readFileSync(full, 'utf8').split('\n').forEach((line, i) => { if (/<select[\s>]/.test(line)) offenders.push(path.relative(root, full) + ':' + (i + 1)) })
      }
    }
  }
  walk(path.join(root, 'src'))
  assert.deepEqual(offenders, [])
})
