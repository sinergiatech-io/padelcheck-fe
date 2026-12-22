const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')

test('Activos abre la categoría y muestra el próximo partido en la card', () => {
  const card = read('src/features/app/my-tournaments/components/MyTournamentCard.tsx')
  assert.match(card, /myTournamentCategoryPath\(tournament\)/)
  assert.doesNotMatch(card, /active=1/)
  assert.match(card, /Próximo partido/)
})

test('Resultados oficiales muestra la card v3 y la instancia del partido', () => {
  const page = read('src/features/app/player-profile/ProfilePage.tsx')
  assert.match(page, /title="Resultados oficiales"/)
  assert.doesNotMatch(page, /Detalle del torneo/)
  assert.match(page, /Ver cuadro de la categoría/)
  assert.match(page, /match\.stage/)
  assert.match(page, /Compañero/)
})
