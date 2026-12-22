const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')

// El login no muestra «Ayuda y soporte». La ayuda sigue disponible con sesión iniciada
// desde el menú de cuenta, y la ruta pública /help se mantiene.
const root = path.join(__dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')
const loginFile = 'src/features/auth/pages/LoginPage.tsx'
const login = read(loginFile)

test('el login no muestra «Ayuda y soporte»', () => {
  assert.ok(!login.includes('Ayuda y soporte'), loginFile + ' muestra «Ayuda y soporte»')
})

test('el login no navega a /help', () => {
  assert.ok(!/navigate\(\s*['"]\/help['"]/.test(login), loginFile + ' navega a /help')
})

test('el login sigue mostrando «Continuar como invitado»', () => {
  assert.ok(login.includes('Continuar como invitado'))
})

test('con sesión iniciada, el menú de cuenta sigue llevando a «Ayuda y soporte»', () => {
  const menu = read('src/features/auth/components/AccountMenu.tsx')
  assert.match(menu, /navigate\('\/help'\)[^\n]*>Ayuda y soporte<\/button>/)
})

test('la ruta pública /help y el aviso de reporte ante errores siguen existiendo', () => {
  const routes = read('src/routes/index.tsx')
  assert.match(routes, /<Route path="\/help" element=/)
  assert.match(routes, /<ReportNotice \/>/)
})
