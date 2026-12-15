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

const model = loadModule('src/features/club/events/event-model.ts')
const cover = read('src/features/app/events/components/EventFlyerCover.tsx')
const sharedCard = read('src/features/app/events/components/EventCard.tsx')
const clubPage = read('src/features/club/events/ClubEventsPage.tsx')
const field = read('src/features/club/events/EventFlyerField.tsx')
const flyer = 'https://cdn.test/f.jpg'
const saved = { name: 'Copa', startDate: '2026-12-10', endDate: '2026-12-12', playCalendarPreset: 'WEEKEND', venues: [{ id: 'v1' }], courtIds: ['c1'] }

test('the wizard starts from the saved flyer and sends nothing about it when it did not change', () => {
  const draft = model.eventDraft({ ...saved, flyerUrl: '/api/media/clubs/1/event_flyer-a.jpg', flyerPositionY: 25 })
  assert.equal(draft.flyerUrl, '/api/media/clubs/1/event_flyer-a.jpg')
  assert.equal(draft.flyerMediaKey, null)
  assert.equal(draft.flyerPositionY, 25)
  assert.equal(draft.clearFlyer, false)
  const write = model.eventWrite({ ...draft, name: '  Copa  ' })
  assert.equal(write.name, 'Copa')
  assert.equal('flyerMediaKey' in write || 'clearFlyer' in write || 'flyerUrl' in write || 'flyerPositionY' in write, false)
  assert.equal(model.eventDraft().flyerUrl, null)
})

test('a new upload travels as its key and framing position and replaces the saved flyer', () => {
  const draft = model.withUploadedFlyer(model.eventDraft({ ...saved, flyerUrl: flyer }), { mediaKey: 'clubs/1/event_flyer-b.webp', url: '/api/media/clubs/1/event_flyer-b.webp' }, 0)
  assert.equal(draft.flyerUrl, '/api/media/clubs/1/event_flyer-b.webp')
  assert.deepEqual({ key: model.eventWrite(draft).flyerMediaKey, clear: model.eventWrite(draft).clearFlyer }, { key: 'clubs/1/event_flyer-b.webp', clear: undefined })
  assert.equal(model.eventWrite(draft).flyerPositionY, 0)
})

test('removing a saved flyer clears it; removing one that was never saved sends nothing', () => {
  const edited = model.withoutFlyer(model.eventDraft({ ...saved, flyerUrl: flyer }), { ...saved, flyerUrl: flyer })
  assert.equal(edited.flyerUrl, null)
  assert.equal(model.eventWrite(edited).clearFlyer, true)
  assert.equal(model.eventWrite(edited).flyerMediaKey, undefined)
  const created = model.withoutFlyer(model.withUploadedFlyer(model.eventDraft(), { mediaKey: 'k', url: '/u' }), undefined)
  assert.equal('clearFlyer' in model.eventWrite(created) || 'flyerMediaKey' in model.eventWrite(created), false)
  const reAdded = model.withUploadedFlyer(edited, { mediaKey: 'k2', url: '/u2' })
  assert.equal(model.eventWrite(reAdded).clearFlyer, undefined)
  assert.equal(model.eventWrite(reAdded).flyerMediaKey, 'k2')
})

test('flyer files: PNG, JPEG or WebP up to 5 MB, with the club media messages', () => {
  for (const type of ['image/png', 'image/jpeg', 'image/webp']) assert.equal(model.flyerFileError({ type, size: 5 * 1024 * 1024 }), null, type)
  for (const type of ['image/gif', 'image/svg+xml', 'application/pdf', '']) assert.equal(model.flyerFileError({ type, size: 10 }), 'Usá PNG, JPEG o WebP', type)
  assert.equal(model.flyerFileError({ type: 'image/jpeg', size: 5 * 1024 * 1024 + 1 }), 'La imagen supera 5 MB')
  assert.match(field, /'No pudimos subir la imagen\. Probá de nuevo\.'/)
  assert.match(field, /accept=\{FLYER_TYPES\.join\(','\)\}/)
})

test('the flyer can only be edited where the event is editable: draft and published', () => {
  assert.equal(model.canEditEvent('DRAFT'), true)
  assert.equal(model.canEditEvent('PUBLISHED'), true)
  for (const status of ['INSCRIPTION_OPEN', 'INSCRIPTION_CLOSED', 'IN_PROGRESS', 'FINISHED', 'CANCELLED']) assert.equal(model.canEditEvent(status), false, status)
  assert.match(clubPage, /<EventFlyerField clubId=\{clubId\}/)
})

test('the franja shows the flyer centered and cropped, or the lime gradient, and opens the shared viewer', () => {
  assert.match(cover, /object-cover object-center/)
  assert.match(cover, /<FullscreenImageViewer url=\{flyer\} label=\{'Flyer de ' \+ title\} closeLabel="Cerrar flyer"/)
  assert.match(cover, /onError=\{\(\) => setFailedUrl\(flyer\)\}/)
  assert.match(cover, /style=\{flyer \? undefined : gradientStyle\}/)
  assert.match(cover, /<button type="button" aria-label=\{'Ver flyer de ' \+ title\}/)
  assert.doesNotMatch(cover, /text-primary|text-\[#C9CF38\]/i)
})

test('every card keeps its franja height and uses the flyer cover', () => {
  assert.match(sharedCard, /<EventFlyerCover flyerUrl=\{event\.flyerUrl\} title=\{event\.title\} className="h-\[111px\] rounded-t-2xl"/)
  assert.match(sharedCard, /gradientStyle=\{\{ backgroundImage: EVENT_HERO_GRADIENT_CSS \}\}/)
  assert.match(clubPage, /<EventFlyerCover flyerUrl=\{event\.flyerUrl\} title=\{event\.name\} className="h-\[110px\]"/)
  // The hub renders the shared tournament card at every width (no separate desktop franja).
  assert.match(clubPage, /<TournamentCard detail clubHub/)
  assert.doesNotMatch(clubPage, /h-\[100px\] rounded-2xl/)
  assert.doesNotMatch(clubPage, /flex h-\[110px\]|flex h-\[100px\]/)
})

test('the flyer button never lives inside the card link', () => {
  assert.doesNotMatch(sharedCard, /<Link[^>]*>\{card\}<\/Link>/)
  assert.match(sharedCard, /\{card\}\r?\n\s*<Link to=\{href \?\? `\/app\/events\/\$\{event\.id\}`\} aria-label=\{'Ver detalles de ' \+ event\.title\}/)
})

test('club list titles always start on the left, draft or not', () => {
  assert.match(clubPage, /<h2 className="flex-1 text-base font-semibold">\{event\.name\}<\/h2>/)
  const card = clubPage.slice(clubPage.indexOf('function EventCard('), clubPage.indexOf('function EventScreen('))
  assert.doesNotMatch(card, /text-center|textAlign/)
  assert.doesNotMatch(card, /status !== 'DRAFT'/)
})

test('player, public and club data carry the flyer to the cards', () => {
  assert.match(read('src/features/app/events/api/events.api.ts'), /flyerUrl: event\.flyerUrl \?\? null/)
  assert.match(read('src/features/public-tournaments/display.ts'), /flyerUrl: event\.flyerUrl \?\? null/)
  assert.match(clubPage, /priceLabel: event\.entryFee == null \? undefined : eventPrice\(event\.entryFee\), flyerUrl: event\.flyerUrl/)
  assert.match(read('src/features/club/events/event-api.ts'), /base\(clubId\) \+ '\/media\/flyer'/)
})
