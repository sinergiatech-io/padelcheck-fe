/** History state flag of the entry pushed while a fullscreen image viewer is open, so Back closes it. */
export const IMAGE_VIEWER_STATE = 'imageViewer'

export function isImageViewerEntry(state: unknown) {
  return typeof state === 'object' && state !== null && (state as Record<string, unknown>)[IMAGE_VIEWER_STATE] === true
}
