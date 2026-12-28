const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')

const root = path.join(__dirname, '..')
const read = file => fs.readFileSync(path.join(root, file), 'utf8')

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

const model = loadModule('src/features/club/profile/club-profile-model.ts')

test('la portada usa object-position 50+offset y escala desde ese mismo punto, sin translate', () => {
  const s = model.coverMediaStyle({ offsetX: 50, offsetY: -20, scale: 2 })
  assert.equal(s.objectFit, 'cover')
  assert.equal(s.objectPosition, '100% 30%')
  assert.equal(s.transform, 'scale(2)')
  assert.equal(s.transformOrigin, '100% 30%')
  assert.doesNotMatch(s.transform, /translate/)
  const c = model.coverMediaStyle(null)
  assert.equal(c.objectPosition, '50% 50%')
  assert.equal(c.transform, 'scale(1)')
})

test('la posición se limita a 0…100 % aunque llegue un offset fuera de −50…50', () => {
  assert.equal(model.coverPosition(-80), 0)
  assert.equal(model.coverPosition(80), 100)
  assert.equal(model.coverMediaStyle({ offsetX: -50, offsetY: 50, scale: 1 }).objectPosition, '0% 100%')
})

test('el logo conserva su estilo anterior (contain + translate + scale desde el centro)', () => {
  const s = model.framedMediaStyle({ offsetX: 10, offsetY: -5, scale: 1.5 }, 'contain')
  assert.equal(s.objectFit, 'contain')
  assert.equal(s.transform, 'translate(10%, -5%) scale(1.5)')
  assert.equal(s.transformOrigin, 'center center')
  assert.equal(s.objectPosition, undefined)
})

test('el sobrante se calcula por eje según la proporción de la imagen y el zoom', () => {
  const frame = { width: 370, height: 184 }
  // Vertical 900×1600: cubre por ancho, sobra alto; nada a lo ancho con zoom 1.
  const tall = model.coverOverflow({ width: 900, height: 1600 }, frame, 1)
  assert.ok(Math.abs(tall.y - (1600 * 370 / 900 - 184)) < 1e-6)
  assert.ok(tall.x < 1e-6)
  // Ancha 2400×800: sobra ancho.
  const wide = model.coverOverflow({ width: 2400, height: 800 }, frame, 1)
  assert.ok(Math.abs(wide.x - (2400 * 184 / 800 - 370)) < 1e-6)
  assert.ok(wide.y < 1e-6)
  // Con zoom 2 aparece sobrante en los dos ejes.
  const z2 = model.coverOverflow({ width: 900, height: 1600 }, frame, 2)
  assert.ok(Math.abs(z2.x - 370) < 1e-6)
  assert.ok(z2.y > tall.y)
  assert.deepEqual(model.coverOverflow({ width: 0, height: 0 }, frame, 1), { x: 0, y: 0 })
})

test('el arrastre sigue al dedo y se limita a −50…50', () => {
  // Arrastrar 50 px hacia abajo con 200 px de sobrante baja el offset 25.
  assert.equal(model.dragCoverOffset(0, 50, 200), -25)
  // Arrastrar hacia arriba sube el offset.
  assert.equal(model.dragCoverOffset(0, -50, 200), 25)
  assert.equal(model.dragCoverOffset(40, -100, 200), 50)
  assert.equal(model.dragCoverOffset(-40, 100, 200), -50)
  // Sin sobrante en el eje no se mueve.
  assert.equal(model.dragCoverOffset(10, 80, 0), 10)
})

test('todas las vistas de la portada usan el estilo nuevo y el logo sigue con el anterior', () => {
  const info = read('src/features/club/profile/ClubInfoPage.tsx')
  const pub = read('src/features/club/profile/ClubPublicProfilePage.tsx')
  assert.doesNotMatch(info, /framedMediaStyle\([^)]*'cover'\)/)
  assert.doesNotMatch(pub, /framedMediaStyle\([^)]*'cover'\)/)
  assert.match(info, /style=\{coverMediaStyle\(draft\.coverFraming\)\}/)
  assert.match(pub, /style=\{coverMediaStyle\(profile\.coverFraming\)\}/)
  assert.match(info, /framedMediaStyle\(draft\.logoFraming, 'contain'\)/)
  assert.match(pub, /framedMediaStyle\(profile\.logoFraming, 'contain'\)/)
  assert.match(info, /Arrastrá la imagen para elegir qué parte se ve/)
  assert.match(info, /setPointerCapture/)
  assert.match(info, /touch-none/)
})
