const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')

// Hasta que haya un diseño desktop, la web en desktop tiene que verse y funcionar igual que en mobile.
// «Continuar como invitado» en /login no debe ocultarse por breakpoint (antes tenía md:hidden).
const file = 'src/features/auth/pages/LoginPage.tsx'
const src = readFileSync(path.join(__dirname, '..', file), 'utf8')

const BREAKPOINT_HIDE = /^(?:(?:sm|md|lg|xl|2xl|max-sm|max-md|max-lg|max-xl|max-2xl):)+(?:hidden|invisible|collapse|sr-only)$/
const ALWAYS_HIDE = /^(?:hidden|invisible|collapse|sr-only)$/

function guestButtons() {
  // Atributos que pueden contener '>' (p. ej. onClick={() => ...}).
  const re = /<Button\b((?:[^>]|=>)*?)>\s*Continuar como invitado\s*<\/Button>/g
  return [...src.matchAll(re)].map(m => ({
    attrs: m[1],
    line: src.slice(0, m.index).split('\n').length,
  }))
}

test('el login tiene el botón «Continuar como invitado»', () => {
  assert.equal(guestButtons().length, 1, 'se esperaba un único botón «Continuar como invitado»')
})

test('«Continuar como invitado» se muestra en todos los anchos (sin md:hidden ni variantes por breakpoint)', () => {
  for (const { attrs, line } of guestButtons()) {
    const cls = /className="([^"]*)"/.exec(attrs)
    assert.ok(cls, file + ':' + line + ' no tiene className literal')
    const classes = cls[1].split(/\s+/).filter(Boolean)
    const hiding = classes.filter(c => BREAKPOINT_HIDE.test(c) || ALWAYS_HIDE.test(c))
    assert.deepEqual(hiding, [], file + ':' + line + ' oculta el botón de invitado: ' + hiding.join(' '))
    assert.doesNotMatch(attrs.replace(/aria-hidden="[^"]*"/g, ''), /(?:^|\s)hidden(?:\s|=|$)/, file + ':' + line + ' tiene el atributo hidden')
  }
})

test('«Continuar como invitado» sigue llevando a la consulta pública de torneos', () => {
  for (const { attrs, line } of guestButtons()) {
    assert.match(attrs, /navigate\('\/tournaments'\)/, file + ':' + line + ' no navega a /tournaments')
  }
})
