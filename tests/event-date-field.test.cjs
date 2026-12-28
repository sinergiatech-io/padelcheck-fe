const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const root = path.join(__dirname, '..')

function resolveFile(base) {
  for (const ext of ['', '.ts', '.tsx']) {
    try { if (require('node:fs').statSync(base + ext).isFile()) return base + ext } catch { /* siguiente extensión */ }
  }
  throw new Error('missing ' + base)
}

/** Compiles a TS/TSX source file of the app to CommonJS, resolving the @/ alias (same approach as input-temporal). */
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
const { EventDateField } = load('src/features/club/events/EventDateField.tsx')

function inputClasses(props) {
  const html = renderToStaticMarkup(React.createElement(EventDateField, { label: 'Fecha de inicio', value: '2026-12-26', onValueChange() {}, ...props }))
  const input = /<input\b[^>]*>/.exec(html)[0]
  return new Set(/class="([^"]*)"/.exec(input)[1].split(/\s+/))
}

for (const type of ['date', 'datetime-local']) {
  test('EventDateField type=' + type + ': el campo queda flex (centrado vertical en iOS Safari) y no block', () => {
    // El wizard pasa h-14 (56 px) y la ventana de inscripción h-11 (44 px).
    for (const className of ['h-14 w-full rounded-lg border px-4', 'h-11 w-full rounded-lg border px-4']) {
      const classes = inputClasses({ type, className })
      assert.ok(classes.has('flex'), 'flex del Input compartido para date/time')
      assert.ok(classes.has('items-center'), 'items-center centra el valor')
      assert.ok(!classes.has('block'), 'block pisaba a flex por twMerge y en WebKit el valor quedaba arriba')
      assert.ok(classes.has('event-date-input') && classes.has('appearance-none') && classes.has('py-0'))
    }
  })
}
