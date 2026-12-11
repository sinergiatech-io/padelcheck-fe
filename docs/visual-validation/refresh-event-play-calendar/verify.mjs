// BASE=http://localhost:5461 node verify.mjs
import { webkit, chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
const BASE = process.env.BASE || 'http://localhost:5461'
const OUT = '/workspace/play-calendar-refresh/evidence'; mkdirSync(OUT, { recursive: true })
const CLUB = '11111111-1111-4111-8111-111111111111'
const user = { userId: '22222222-2222-4222-8222-222222222222', email: 'club@example.test', firstName: 'Nico', lastName: 'C',
  platformRole: 'USER', hasLocalPassword: true, hasPlayerProfile: false, playerId: null,
  clubMemberships: [{ membershipId: 'm1', clubId: CLUB, role: 'CLUB_ADMIN' }], activeClub: { clubId: CLUB, name: 'Sunset' },
  accessContexts: [{ activity: 'CLUB', clubId: CLUB, membershipId: 'm1', role: 'CLUB_ADMIN', initialSetupStatus: 'COMPLETED', clubStatus: 'ACTIVE',
    permissions: ['MANAGE_TOURNAMENTS', 'MANAGE_CLUB_SETTINGS', 'MANAGE_CLUB_PLAYERS', 'VIEW_CLUB_PLAYERS'] }] }
const venues = [{ id: 'v1', name: 'Sunset', city: 'Necochea', region: 'Buenos Aires' }]
const mkEvent = (playCalendarStatus, playCalendarPreset = 'WEEKEND') => ({ id: 'e1', name: 'Copa Necochea 2026', startDate: '2026-12-19', endDate: '2026-12-20', venues,
  status: 'INSCRIPTION_CLOSED', divisionCount: 1, entryFee: 40000, registrationOpenAt: '2026-11-01T12:00:00Z', registrationCloseAt: '2026-12-10T12:00:00Z',
  registrationCloseMode: 'MANUAL', playCalendarPreset, playCalendarStatus, courtIds: ['c1'], schedulingMode: null,
  playCalendarDays: playCalendarStatus === 'COMPLETE' ? [{ date: '2026-12-19', intervals: [{ open: '09:00', close: '22:00' }] }] : [] })
const division = { id: 'd1', eventId: 'e1', name: 'Caballeros · Suma 12', criterion: 'SUMA', categoryId: null, categoryCode: null, categoryName: null, secondCategoryId: null,
  secondCategoryCode: null, secondCategoryName: null, sumTarget: 12, genderType: 'MALE', maxPairs: 16, confirmedPairCount: 6, waitlistPairCount: 0,
  unscheduledMatchCount: 0, thirdSetMode: 'NORMAL_SET', substitutesAllowed: false, status: 'INSCRIPTION_CLOSED', cancelledAt: null }

const results = []
const check = (name, actual, expected) => { const ok = JSON.stringify(actual) === JSON.stringify(expected); results.push({ name, actual, expected, ok })
  console.log(ok ? 'OK  ' : 'FAIL', name, '→', JSON.stringify(actual), ok ? '' : `(esperado ${JSON.stringify(expected)})`) }

// scenario: initial event + sequence of refresh outcomes ('COMPLETE' | 'INCOMPLETE' | 'ERROR' | 'HOLD')
async function scenario(browser, engine, label, viewport, name, { status = 'INCOMPLETE', preset = 'WEEKEND', outcomes = [], delay = 400 }, steps) {
  const mobile = viewport.width < 768
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile, locale: 'es-AR', timezoneId: 'America/Argentina/Buenos_Aires' })
  await context.addInitScript(([u]) => {
    localStorage.setItem('padelcheck_token', 'mock-token'); localStorage.setItem('padelcheck_user', JSON.stringify(u))
    localStorage.setItem('padelcheck_session_expires_at', String(Date.now() + 36e5))
  }, [user])
  const page = await context.newPage()
  const errors = []; page.on('pageerror', e => errors.push(e.message))
  let event = mkEvent(status, preset); const calls = []; let release
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort())
  await page.route('**/api/**', async route => {
    const p = new URL(route.request().url()).pathname.replace(/^\/api/, '')
    const send = (body, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(body) })
    const ev = `/clubs/${CLUB}/events`
    if (p === '/auth/me') return send(user)
    if (p === `${ev}/e1/play-calendar/refresh` && route.request().method() === 'POST') {
      const outcome = outcomes[calls.length] ?? 'HOLD'; calls.push(outcome)
      if (outcome === 'HOLD') { await new Promise(r => { release = r }); return route.abort().catch(() => {}) }
      await new Promise(r => setTimeout(r, delay))
      if (outcome === 'ERROR') return send({ message: 'boom' }, 500)
      event = mkEvent(outcome, preset); return send(event)
    }
    if (p === `${ev}/e1`) return send(event)
    if (p === `${ev}/e1/divisions`) return send([division])
    if (p === `${ev}`) return send([event])
    return send([], 200)
  })
  const tag = `${engine}-${label}-${name}`
  const N = s => `[${engine} ${label} ${name}] ${s}`
  await page.goto(BASE + '/club/events/e1')
  const openDialog = async () => {
    if (mobile) {
      await page.getByRole('button', { name: 'Acciones del evento' }).click({ timeout: 20000 })
      await page.getByRole('button', { name: /Generar zonas y cruces/ }).last().click()
    } else {
      await page.getByRole('button', { name: 'Generar torneo' }).click({ timeout: 20000 })
    }
  }
  await page.getByRole('button', { name: mobile ? 'Acciones del evento' : 'Generar torneo' }).waitFor({ timeout: 20000 })
  await page.waitForTimeout(400)
  if (mobile) await page.screenshot({ path: `${OUT}/${engine}-${label}-${name}-0-menu.png` }).catch(() => {})
  await openDialog()
  const dialog = page.getByRole('dialog')
  await dialog.waitFor()
  const h = {
    page, dialog, calls, N, check, reopen: openDialog,
    auto: () => dialog.locator('input[name="schedulingMode"][value="AUTO"]'),
    manual: () => dialog.locator('input[name="schedulingMode"][value="MANUAL"]'),
    generate: () => dialog.getByRole('button', { name: /^Generar/ }),
    shot: async step => {
      await page.evaluate(() => document.getAnimations().forEach(a => { a.pause(); a.currentTime = 300 }))
      await page.screenshot({ path: `${OUT}/${tag}-${step}.png` })
      await page.evaluate(() => document.getAnimations().forEach(a => a.play()))
    },
    overflow: () => dialog.evaluate(d => d.scrollWidth - d.clientWidth),
  }
  await steps(h)
  check(N('sin overflow horizontal en el modal'), (await h.overflow()) <= 0, true)
  check(N('sin errores de página'), errors.join(';'), '')
  release?.()
  await context.close()
}

const COPY = { checking: 'Verificando calendario del club…', incomplete: 'El calendario sigue incompleto: hay días del evento sin horario configurado en el club.', error: 'No pudimos verificar el calendario.' }

async function run(engine, label, viewport) {
  const browser = await (engine === 'webkit' ? webkit : chromium).launch()
  try {
  // 1) loading: refresh pending; manual stays usable
  await scenario(browser, engine, label, viewport, '1-verificando', { outcomes: ['HOLD'] }, async h => {
    await h.dialog.getByText(COPY.checking).waitFor()
    check(h.N('radio automático oculto'), await h.auto().count(), 0)
    check(h.N('loader 18px'), await h.dialog.locator('[data-calendar-check="checking"] span.animate-spin').evaluate(e => e.offsetWidth), 18)
    check(h.N('Generar deshabilitado sin selección'), await h.generate().isDisabled(), true)
    await h.shot('a-loading')
    await h.manual().check()
    check(h.N('manual seleccionable durante la verificación'), await h.manual().isChecked(), true)
    check(h.N('Generar habilitado con manual'), await h.generate().isEnabled(), true)
    await h.shot('b-manual-durante-loading')
  })
  // 2) loading -> COMPLETE: auto preselected; cache updated (reopen makes no new call)
  await scenario(browser, engine, label, viewport, '2-listo', { outcomes: ['COMPLETE'], delay: 700 }, async h => {
    await h.dialog.getByText(COPY.checking).waitFor()
    await h.auto().waitFor()
    check(h.N('automático preseleccionado'), await h.auto().isChecked(), true)
    check(h.N('Generar habilitado'), await h.generate().isEnabled(), true)
    await h.page.waitForTimeout(500)
    check(h.N('Generar lima con texto oscuro'), await h.generate().evaluate(b => [getComputedStyle(b).backgroundColor, getComputedStyle(b).color]), ['rgb(201, 207, 56)', 'rgb(18, 15, 24)'])
    check(h.N('un solo llamado'), h.calls.length, 1)
    await h.shot('a-completo')
    await h.dialog.getByRole('button', { name: 'Cancelar' }).click()
    await h.dialog.waitFor({ state: 'detached' }).catch(() => {})
    await h.reopen()
    await h.page.getByRole('dialog').waitFor()
    check(h.N('reabrir: ya COMPLETE en caché, sin nuevo llamado'), [await h.auto().isChecked(), h.calls.length], [true, 1])
  })
  // 3) loading -> still INCOMPLETE
  await scenario(browser, engine, label, viewport, '3-incompleto', { outcomes: ['INCOMPLETE'] }, async h => {
    await h.dialog.getByText(COPY.incomplete).waitFor()
    check(h.N('automático deshabilitado'), await h.auto().isDisabled(), true)
    check(h.N('manual preseleccionado'), await h.manual().isChecked(), true)
    check(h.N('Generar habilitado'), await h.generate().isEnabled(), true)
    check(h.N('sin aviso rojo duplicado abajo'), await h.dialog.getByText(/requiere un calendario completo/).count(), 0)
    await h.shot('a-incompleto')
  })
  // 4) error -> Reintentar -> COMPLETE
  await scenario(browser, engine, label, viewport, '4-error', { outcomes: ['ERROR', 'COMPLETE'], delay: 700 }, async h => {
    await h.dialog.getByText(COPY.error).waitFor()
    check(h.N('automático deshabilitado'), await h.auto().isDisabled(), true)
    check(h.N('manual preseleccionado'), await h.manual().isChecked(), true)
    check(h.N('Generar habilitado'), await h.generate().isEnabled(), true)
    await h.shot('a-error')
    await h.dialog.getByRole('button', { name: 'Reintentar' }).click()
    await h.dialog.getByText(COPY.checking).waitFor()
    check(h.N('reintentando mantiene manual'), await h.manual().isChecked(), true)
    await h.shot('b-reintentando')
    await h.auto().waitFor()
    check(h.N('tras reintentar: automático preseleccionado'), await h.auto().isChecked(), true)
    check(h.N('dos llamados'), h.calls.length, 2)
    await h.shot('c-reintento-completo')
  })
  // 5) already COMPLETE: no call
  await scenario(browser, engine, label, viewport, '5-ya-completo', { status: 'COMPLETE' }, async h => {
    await h.auto().waitFor(); await h.page.waitForTimeout(500)
    check(h.N('sin llamado ni loading'), [h.calls.length, await h.dialog.getByText(COPY.checking).count(), await h.auto().isChecked()], [0, 0, true])
  })
  // 6) CUSTOM: no call, inline custom note
  await scenario(browser, engine, label, viewport, '6-custom', { preset: 'CUSTOM' }, async h => {
    await h.dialog.getByText(/calendario personalizado/).waitFor(); await h.page.waitForTimeout(500)
    check(h.N('sin llamado, manual preseleccionado'), [h.calls.length, await h.manual().isChecked(), await h.auto().isDisabled()], [0, true, true])
    await h.shot('a-custom')
  })
  // 7) manual picked during loading is kept when COMPLETE arrives
  await scenario(browser, engine, label, viewport, '7-manual-respetado', { outcomes: ['COMPLETE'], delay: 1500 }, async h => {
    await h.dialog.getByText(COPY.checking).waitFor()
    await h.manual().check()
    await h.auto().waitFor()
    check(h.N('manual se mantiene'), [await h.manual().isChecked(), await h.auto().isChecked(), await h.auto().isEnabled()], [true, false, true])
  })
  } finally { await browser.close() }
}
const all = [['webkit', 'mobile390', { width: 390, height: 844 }], ['chromium', 'mobile390', { width: 390, height: 844 }],
  ['webkit', 'desktop1280', { width: 1280, height: 800 }], ['chromium', 'desktop1280', { width: 1280, height: 800 }]]
const matrix = process.env.ONLY ? all.filter(([e, l]) => `${e}-${l}`.includes(process.env.ONLY)) : all
for (const [e, l, v] of matrix) { try { await run(e, l, v) } catch (err) { results.push({ name: `${e} ${l} CRASH`, actual: String(err).slice(0, 300), ok: false }); console.log('CRASH', e, l, String(err).slice(0, 500)) } }
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1))
console.log(`\n${results.filter(r => r.ok).length}/${results.length} OK`)
process.exit(0)
