/** Photos uploaded to PadelCheck are served by the API behind the session token (`GET /players/{id}/avatar/{version}`). */
export const AVATAR_PATH = /^\/players\/[0-9a-f-]{36}\/avatar\/[0-9a-f-]{36}$/i

/** History state flag of the entry pushed while the fullscreen photo viewer is open, so Back closes it. */
export const PHOTO_VIEWER_STATE = 'profilePhotoViewer'

export type AvatarSource =
  | { kind: 'api'; path: string }
  | { kind: 'remote'; url: string }
  | { kind: 'none' }

export function avatarSource(profilePhotoUrl?: string | null): AvatarSource {
  const value = profilePhotoUrl?.trim() ?? ''
  if (AVATAR_PATH.test(value)) return { kind: 'api', path: value }
  if (value.startsWith('https://')) return { kind: 'remote', url: value }
  return { kind: 'none' }
}

export function avatarInitials(firstName?: string | null, lastName?: string | null) {
  return [firstName, lastName].map(name => name?.trim().charAt(0) ?? '').join('').toUpperCase()
}

export type AvatarView = 'photo' | 'loading' | 'initials'

/**
 * `pending`: the authenticated download is still running. `url`: the image to show (preview, remote or blob URL).
 * The photo replaces the spinner only after the browser decoded it; a failed download or image falls back to initials.
 */
export function avatarView({ pending, url, loadedUrl, failedUrl }: {
  pending: boolean; url?: string; loadedUrl?: string; failedUrl?: string
}): AvatarView {
  if (url && failedUrl !== url) return loadedUrl === url ? 'photo' : 'loading'
  return pending ? 'loading' : 'initials'
}

export function isPhotoViewerEntry(state: unknown) {
  return typeof state === 'object' && state !== null && (state as Record<string, unknown>)[PHOTO_VIEWER_STATE] === true
}
