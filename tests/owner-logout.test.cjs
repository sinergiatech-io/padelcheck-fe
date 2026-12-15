const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')

// El panel del dueño (/owner/*) tiene que permitir «Cerrar sesión», igual que el resto de las áreas,
// y hasta que haya diseño desktop se muestra en todos los anchos (sin md:hidden).
const file = 'src/features/owner/OwnerShell.tsx'
const src = readFileSync(path.join(__dirname, '..', file), 'utf8')

const BREAKPOINT_HIDE = /^(?:(?:sm|md|lg|xl|2xl|max-sm|max-md|max-lg|max-xl|max-2xl):)+(?:hidden|invisible|collapse|sr-only)$/
const ALWAYS_HIDE = /^(?:hidden|invisible|collapse|sr-only)$/

function logoutButtons() {
  // Atributos que pueden contener '>' (p. ej. onClick={() => ...}).
  const re = /<button\b((?:[^>]|=>)*?)>\s*Cerrar sesión\s*<\/button>/g
  return [...src.matchAll(re)].map(m => ({ attrs: m[1], line: src.slice(0, m.index).split('\n').length }))
}

test('el shell del dueño tiene un único botón «Cerrar sesión»', () => {
  assert.equal(logoutButtons().length, 1, file + ' no tiene exactamente un botón «Cerrar sesión»')
})

test('«Cerrar sesión» usa el logout de useAuth y vuelve al login', () => {
  assert.match(src, /import \{ useAuth \} from '@\/context\/AuthContext'/)
  assert.match(src, /const \{[^}]*\blogout\b[^}]*\} = useAuth\(\)/)
  for (const { attrs, line } of logoutButtons()) {
    assert.match(attrs, /logout\(\)/, file + ':' + line + ' no llama a logout()')
    assert.match(attrs, /navigate\((?:ROUTES\.login|'\/login'),\s*\{\s*replace:\s*true\s*\}\)/, file + ':' + line + ' no navega al login con replace')
  }
})

test('«Cerrar sesión» se muestra en todos los anchos (sin md:hidden ni variantes por breakpoint)', () => {
  for (const { attrs, line } of logoutButtons()) {
    const cls = /className="([^"]*)"/.exec(attrs)
    assert.ok(cls, file + ':' + line + ' no tiene className literal')
    const hiding = cls[1].split(/\s+/).filter(c => BREAKPOINT_HIDE.test(c) || ALWAYS_HIDE.test(c))
    assert.deepEqual(hiding, [], file + ':' + line + ' oculta el botón: ' + hiding.join(' '))
  }
})

test('el botón no usa texto lima (#C9CF38 / primary) sobre fondo claro', () => {
  for (const { attrs, line } of logoutButtons()) {
    assert.doesNotMatch(attrs, /text-primary|#c9cf38/i, file + ':' + line + ' usa texto lima')
  }
})
