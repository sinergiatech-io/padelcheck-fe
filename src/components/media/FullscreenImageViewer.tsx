import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { openModalDialog } from '@/lib/modal-dialog'
import { IMAGE_VIEWER_STATE, isImageViewerEntry } from './image-viewer'

type FullscreenImageViewerProps = {
  url: string
  /** Accessible name of the dialog and the image, e.g. "Foto de perfil" or "Flyer del evento". */
  label: string
  /** Accessible name of the close button. */
  closeLabel: string
  onClosed: () => void
}

/**
 * Fullscreen image on the dark brand background, shared by the profile photo (KAN-277) and the event flyer
 * (KAN-278). It closes with the X, a tap outside the image, Esc, or the browser/Android Back button: opening
 * pushes a history entry, and every close path goes back through it.
 */
export function FullscreenImageViewer({ url, label, closeLabel, onClosed }: FullscreenImageViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const photo = useRef<HTMLImageElement>(null)
  const closed = useRef(onClosed)
  const dismissing = useRef(false)
  useEffect(() => { closed.current = onClosed }, [onClosed])

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (!isImageViewerEntry(window.history.state)) {
      window.history.pushState({ ...(window.history.state ?? {}), [IMAGE_VIEWER_STATE]: true }, '')
    }
    openModalDialog(element)
    const onPop = () => closed.current()
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      if (element.open) element.close()
    }
  }, [])

  function dismiss() {
    if (dismissing.current) return
    dismissing.current = true
    if (isImageViewerEntry(window.history.state)) window.history.back()
    else closed.current()
  }

  // Portal: the viewer can open from a card that is itself a link, so it must not live inside that anchor.
  return createPortal(<dialog ref={dialog} aria-label={label}
    className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-[#120F18] p-0 text-white backdrop:bg-[#120F18]"
    onCancel={event => { event.preventDefault(); dismiss() }}
    onClick={event => { event.stopPropagation(); if (event.target !== photo.current) dismiss() }}>
    <div className="flex h-full w-full items-center justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(4rem,env(safe-area-inset-top))]">
      <img ref={photo} src={url} alt={label} className="max-h-full max-w-full select-none object-contain" draggable={false} />
    </div>
    <button type="button" aria-label={closeLabel} onClick={dismiss}
      className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] grid h-11 w-11 place-items-center rounded-full text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
      <X size={24} aria-hidden="true" />
    </button>
  </dialog>, document.body)
}
