const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')

const root = path.join(__dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')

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

const model = loadModule('src/components/profile/profile-avatar.ts')
const viewerModel = loadModule('src/components/media/image-viewer.ts')
const apiPhoto = '/players/0d6f7f3c-6a0e-4f0b-9b5e-0c1d2e3f4a5b/avatar/7c9e6679-7425-40de-944b-e07fc1f90ae7'
const component = read('src/components/profile/ProfileAvatar.tsx')
const viewer = read('src/components/media/FullscreenImageViewer.tsx')

test('API photos are fetched with the session; https photos load directly; anything else shows initials', () => {
  assert.deepEqual(model.avatarSource(apiPhoto), { kind: 'api', path: apiPhoto })
  assert.deepEqual(model.avatarSource('https://lh3.googleusercontent.com/a/photo'), { kind: 'remote', url: 'https://lh3.googleusercontent.com/a/photo' })
  for (const value of [undefined, null, '', 'http://example.com/a.jpg', '/players/x/avatar/y', 'javascript:alert(1)']) {
    assert.deepEqual(model.avatarSource(value), { kind: 'none' }, String(value))
  }
  assert.match(component, /fetch\(API_BASE \+ apiPath, \{\s*headers: \{ Authorization: 'Bearer ' \+ token \}/)
})

test('initials use the first letter of first and last name', () => {
  assert.equal(model.avatarInitials('ana', 'pérez'), 'AP')
  assert.equal(model.avatarInitials(' Juan ', null), 'J')
  assert.equal(model.avatarInitials(undefined, undefined), '')
})

test('the circle shows a spinner while the photo downloads or decodes, then the photo', () => {
  assert.equal(model.avatarView({ pending: true }), 'loading')
  assert.equal(model.avatarView({ pending: false, url: 'blob:1' }), 'loading')
  assert.equal(model.avatarView({ pending: false, url: 'blob:1', loadedUrl: 'blob:1' }), 'photo')
})

test('missing or broken photos fall back to initials instead of spinning forever', () => {
  assert.equal(model.avatarView({ pending: false }), 'initials')
  assert.equal(model.avatarView({ pending: false, url: 'blob:1', failedUrl: 'blob:1' }), 'initials')
  assert.equal(model.avatarView({ pending: false, url: 'blob:2', loadedUrl: 'blob:1', failedUrl: 'blob:1' }), 'loading')
})

test('the viewer history entry is recognised only by its flag', () => {
  assert.equal(viewerModel.isImageViewerEntry({ [viewerModel.IMAGE_VIEWER_STATE]: true, usr: null }), true)
  assert.equal(viewerModel.isImageViewerEntry({ usr: null, key: 'abc' }), false)
  assert.equal(viewerModel.isImageViewerEntry(null), false)
})

test('the fullscreen viewer opens only for a loaded photo, on the dark brand background, without zoom or download', () => {
  assert.match(component, /if \(!viewable \|\| view !== 'photo' \|\| !url\) return circle/)
  assert.match(component, /<FullscreenImageViewer url=\{url\} label="Foto de perfil" closeLabel="Cerrar foto"/)
  assert.match(viewer, /bg-\[#120F18\]/)
  assert.match(viewer, /backdrop:bg-\[#120F18\]/)
  assert.match(viewer, /aria-label=\{closeLabel\}/)
  assert.doesNotMatch(viewer + component, /download=|zoom|scale-/i)
})

test('the viewer closes with Esc, a tap outside the photo and Back, through the shared dialog helper', () => {
  assert.match(viewer, /openModalDialog\(element\)/)
  assert.doesNotMatch(viewer, /\.showModal\(\)/)
  assert.match(viewer, /onCancel=\{event => \{ event\.preventDefault\(\); dismiss\(\) \}\}/)
  assert.match(viewer, /onClick=\{event => \{ event\.stopPropagation\(\); if \(event\.target !== photo\.current\) dismiss\(\) \}\}/)
  assert.match(viewer, /window\.history\.pushState\(/)
  assert.match(viewer, /addEventListener\('popstate', onPop\)/)
  assert.match(viewer, /window\.history\.back\(\)/)
  assert.match(viewer, /createPortal\(/)
})

test('brand rule: the avatar never puts lime text or a lime spinner on a light background', () => {
  assert.doesNotMatch(component, /text-primary|border-t-primary|border-primary/)
  assert.match(component, /border-t-dark-900/)
})

test('player, edit and club profiles share the authenticated avatar', () => {
  const ownAndOther = read('src/features/app/player-profile/ProfilePage.tsx')
  const edit = read('src/features/app/player-profile/ProfileForms.tsx')
  const club = read('src/features/club/player-profile/ClubPlayerProfilePage.tsx')
  for (const page of [ownAndOther, edit, club]) {
    assert.match(page, /import \{ ProfileAvatar \} from '@\/components\/profile\/ProfileAvatar'/)
  }
  assert.match(ownAndOther, /<ProfileAvatar [^>]*viewable \/>/)
  assert.match(edit, /preview=\{preview\}/)
  assert.doesNotMatch(club, /src=\{player\.profilePhotoUrl\}/)
  assert.match(club, /<Identity player=\{player\} viewable=\{view === 'profile'\} \/>/)
})
