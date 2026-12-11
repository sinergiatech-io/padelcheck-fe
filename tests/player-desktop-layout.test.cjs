const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')
const app = 'src/features/app/'

// Player desktop shell must match club admin: full-width dark top bar, centered `max-w-xl` column, dark bottom nav, no sidebar.

test('AppLayout no monta el sidebar y apila topbar, contenido y bottom nav en columna', () => {
  const src = read(app + 'layout/AppLayout.tsx')
  assert.doesNotMatch(src, /<AppSidebar/)
  assert.doesNotMatch(src, /from '\.\/components\/AppSidebar'/)
  assert.match(src, /flex min-h-screen flex-col/)
})

test('AppLayout mantiene la bottom nav en desktop salvo en subpantallas completas', () => {
  const src = read(app + 'layout/AppLayout.tsx')
  assert.match(src, /playerShell && !profileFullScreen \? <AppBottomNav \/> : null/)
})

test('AppLayout no vuelve a mostrar AppTopbar en desktop sobre las rutas de perfil', () => {
  const src = read(app + 'layout/AppLayout.tsx')
  assert.doesNotMatch(src, /hidden md:block/)
  assert.doesNotMatch(src, /md:bg-background/)
})

test('AppLayout no agrega padding lateral extra en desktop al main (los headers llegan de borde a borde)', () => {
  const src = read(app + 'layout/AppLayout.tsx')
  assert.doesNotMatch(src, /md:p-6/)
})

test('AppBottomNav sigue visible en desktop', () => {
  const src = read(app + 'layout/components/AppBottomNav.tsx')
  assert.doesNotMatch(src, /md:hidden/)
  assert.match(src, /bg-dark-900/)
  assert.match(src, /mx-auto flex max-w-xl/)
  assert.match(src, /text-primary-500/)
})

test('AppTopbar no ofrece el botón de menú lateral ni cambia de alto/nombre en desktop', () => {
  const src = read(app + 'layout/components/AppTopbar.tsx')
  assert.doesNotMatch(src, /Abrir navegación/)
  assert.doesNotMatch(src, /md:h-14/)
  assert.doesNotMatch(src, /md:inline/)
})

test('ProfileHeader es una barra oscura de ancho completo también en desktop', () => {
  const src = read(app + 'player-profile/ProfilePage.tsx')
  const header = src.match(/<header className="([^"]+)"/)[1]
  assert.doesNotMatch(header, /md:/)
  assert.match(header, /bg-dark-900/)
  assert.match(header, /-mx-4 -mt-4/)
})

test('las pantallas de jugador usan la misma columna centrada max-w-xl y no se ensanchan a max-w-3xl', () => {
  for (const file of [
    'events/pages/EventsListPage.tsx',
    'events/pages/EventsLocationPage.tsx',
    'events/pages/EventDetailPage.tsx',
    'events/pages/EventCategoryLayout.tsx',
    'my-tournaments/pages/MyTournamentsPage.tsx',
  ]) {
    const src = read(app + file)
    assert.doesNotMatch(src, /md:max-w-3xl/, file)
    assert.match(src, /md:max-w-xl/, file)
  }
})

test('Jugadores y Mis Torneos conservan el layout mobile en desktop (sin overrides md: de margen)', () => {
  const players = read(app + 'players/PlayersPage.tsx')
  assert.doesNotMatch(players, /md:max-w-\[560px\]|md:mt-0|md:mx-auto/)
  const tournaments = read(app + 'my-tournaments/pages/MyTournamentsPage.tsx')
  assert.doesNotMatch(tournaments, /md:mt-0/)
  assert.doesNotMatch(read(app + 'events/pages/EventsListPage.tsx'), /md:mt-0/)
})

test('Ranking del club muestra ClubBottomNav (Mi Club) solo para el admin de club', () => {
  const src = read('src/features/ranking/RankingPage.tsx')
  assert.match(src, /import \{ ClubBottomNav \} from '@\/features\/club\/category-policy\/ClubBottomNav'/)
  assert.match(src, /const clubNav = destination\?\.kind === 'club'/)
  assert.match(src, /\{clubNav && <ClubBottomNav onDashboard=\{\(\) => navigate\('\/app'\)\} onClub=\{\(\) => navigate\('\/club\/settings'\)\} \/>\}/)
})

test('Ranking del club conserva la navegación de jugador y no agrega bottom nav para visitantes públicos', () => {
  const src = read('src/features/ranking/RankingPage.tsx')
  assert.match(src, /const playerNav = Boolean\(user && destination\?\.kind === 'player'\)/)
  assert.match(src, /\{playerNav && <AppBottomNav eventsActive inline \/>\}/)
  // ClubBottomNav is only ever mounted behind the clubNav guard.
  assert.equal((src.match(/<ClubBottomNav/g) ?? []).length, 1)
  assert.match(src, /flex h-dvh flex-col/)
})
