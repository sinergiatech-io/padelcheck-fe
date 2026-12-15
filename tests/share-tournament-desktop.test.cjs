const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')
const share = 'src/features/public-tournaments/ShareTournament.tsx'

// Hasta que haya diseño desktop, el detalle de evento del jugador muestra "Compartir" en todos los anchos,
// igual que en mobile. En desktop no hay navigator.share, así que se copia el enlace al portapapeles.

test('el botón "Compartir" del detalle de evento del jugador se muestra en todos los anchos (sin md:hidden ni otro breakpoint que lo oculte)', () => {
  const src = read(share)
  const container = src.match(/return <div className="([^"]*)">/)[1]
  assert.doesNotMatch(container, /(?:^|\s)(?:[a-z]+:)*hidden\b/, `el contenedor oculta Compartir: "${container}"`)
  assert.doesNotMatch(src, /md:hidden|lg:hidden|xl:hidden/)
})

test('EventDetailPage sigue montando ShareTournament para eventos publicados', () => {
  const src = read('src/features/app/events/pages/EventDetailPage.tsx')
  assert.match(src, /<ShareTournament id=\{event\.id\} title=\{event\.title\} \/>/)
  const line = src.split('\n').find(l => l.includes('<ShareTournament'))
  assert.doesNotMatch(line, /hidden/)
})

test('si no hay navigator.share, cae al portapapeles y avisa "Enlace copiado"', () => {
  const src = read(share)
  assert.match(src, /if \(navigator\.share\) await navigator\.share\(\{ title, url \}\)\s*else \{\s*await navigator\.clipboard\.writeText\(url\)\s*setFeedback\('Enlace copiado'\)\s*\}/)
  assert.match(src, /\{feedback && <p role="status"[^>]*>\{feedback\}<\/p>\}/)
})

test('si falla compartir o copiar (y no fue cancelado por el usuario), muestra el enlace para copiarlo a mano', () => {
  const src = read(share)
  assert.match(src, /!\(error instanceof DOMException && error\.name === 'AbortError'\)\) setShowLink\(true\)/)
  assert.match(src, /\{showLink && <input aria-label="Enlace público del torneo"/)
})
