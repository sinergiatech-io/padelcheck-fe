const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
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

/** Class list of the <input> the shared component renders for these props. */
function classesOf(props) {
  const html = renderToStaticMarkup(React.createElement(Input, props))
  const input = /<input\b[^>]*>/.exec(html)[0]
  return new Set(/class="([^"]*)"/.exec(input)[1].split(/\s+/))
}

// The modal fields use `h-[42px] w-full … px-2.5` on top of the shared Input; this is what Asignar horario passes.
const callerClass = 'h-[42px] w-full rounded-lg border border-[#d5d5d5] bg-white px-2.5 text-[#120f18]'

for (const type of ['date', 'time', 'datetime-local', 'month', 'week']) {
  test(`type=${type} opts out of the iOS native control sizing`, () => {
    const classes = classesOf({ type, className: callerClass })
    // iOS Safari forces content-box and a min-width on native date/time inputs unless appearance is none.
    assert.ok(classes.has('appearance-none'), 'appearance-none stops the iOS theme from resizing the field')
    assert.ok(classes.has('box-border'), 'box-border keeps h-[42px]/w-full including padding and border')
    assert.ok(classes.has('min-w-0') && classes.has('max-w-full'), 'the field can shrink inside its container')
    assert.ok(classes.has('event-date-input'), 'keeps the ::-webkit-date-and-time-value rule from globals.css')
    // The shared Input default py-2 would make an empty field taller than the 42px selects next to it.
    assert.ok(!classes.has('py-2'), 'py-2 is replaced for temporal inputs')
    assert.ok(classes.has('py-0'))
  })
}

test('the caller classes still win over the temporal defaults', () => {
  const classes = classesOf({ type: 'date', className: callerClass + ' py-3 min-w-[8rem]' })
  assert.ok(classes.has('h-[42px]') && classes.has('px-2.5') && classes.has('w-full'))
  assert.ok(classes.has('py-3') && !classes.has('py-0'), 'an explicit py-* from the caller overrides py-0')
  assert.ok(classes.has('min-w-[8rem]') && !classes.has('min-w-0'))
})

test('non-temporal inputs are unchanged', () => {
  for (const type of [undefined, 'text', 'email', 'password', 'number', 'tel']) {
    const classes = classesOf({ type, className: callerClass })
    assert.ok(classes.has('py-2') && classes.has('flex'), `type=${type} keeps the shared defaults`)
    for (const added of ['appearance-none', 'box-border', 'py-0', 'event-date-input', 'min-w-0', 'max-w-full', 'text-left', 'min-h-0'])
      assert.ok(!classes.has(added), `type=${type} must not get ${added}`)
  }
})
