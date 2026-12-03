import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { API_BASE } from '@/lib/constants'
import { openModalDialog } from '@/lib/modal-dialog'
import { PHOTO_VIEWER_STATE, avatarInitials, avatarSource, avatarView, isPhotoViewerEntry } from './profile-avatar'

type ProfileAvatarProps = {
  firstName?: string | null
  lastName?: string | null
  profilePhotoUrl?: string | null
  /** Local object URL of a photo picked but not saved yet. */
  preview?: string
  className?: string
  /** Tapping a loaded photo opens it fullscreen. */
  viewable?: boolean
}

/**
 * Player photo shared by the player profile, the edit form and the club player profile. API photos need the
 * session token, so they are downloaded with `fetch` and shown through a blob URL; while that runs the circle
 * shows a spinner, and players without a usable photo get their initials.
 */
export function ProfileAvatar({ firstName, lastName, profilePhotoUrl, preview, className = 'h-16 w-16', viewable = false }: ProfileAvatarProps) {
  const { token } = useAuth()
  const source = avatarSource(profilePhotoUrl)
  const apiPath = source.kind === 'api' ? source.path : undefined
  const [download, setDownload] = useState<{ path: string; url?: string }>()
  const [loadedUrl, setLoadedUrl] = useState<string>()
  const [failedUrl, setFailedUrl] = useState<string>()
  const [viewing, setViewing] = useState(false)

  useEffect(() => {
    if (!token || !apiPath) return
    const controller = new AbortController()
    let objectUrl: string | undefined
    void fetch(API_BASE + apiPath, {
      headers: { Authorization: 'Bearer ' + token }, redirect: 'error', signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error('Photo request failed: ' + response.status)
      const photo = await response.blob()
      if (controller.signal.aborted) return
      objectUrl = URL.createObjectURL(photo)
      setDownload({ path: apiPath, url: objectUrl })
    }).catch(() => {
      if (!controller.signal.aborted) setDownload({ path: apiPath })
    })
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [apiPath, token])

  const downloaded = download && download.path === apiPath ? download.url : undefined
  const url = preview ?? (source.kind === 'remote' ? source.url : downloaded)
  const pending = !preview && !!apiPath && !!token && download?.path !== apiPath
  const view = avatarView({ pending, url, loadedUrl, failedUrl })
  const tone = view === 'initials' ? 'bg-primary-500 text-white' : 'bg-[#e7e7e8]'

  const circle = <span className={className + ' relative grid shrink-0 place-items-center overflow-hidden rounded-full text-2xl font-bold ' + tone}>
    {view === 'initials' && <span aria-hidden="true">{avatarInitials(firstName, lastName)}</span>}
    {view === 'loading' && <span role="status" aria-label="Cargando foto de perfil"
      className="block h-1/3 min-h-5 w-1/3 min-w-5 animate-spin rounded-full border-2 border-dark-900/20 border-t-dark-900" />}
    {url && failedUrl !== url && <img src={url} alt="" referrerPolicy="no-referrer"
      className={'absolute inset-0 h-full w-full object-cover' + (view === 'photo' ? '' : ' opacity-0')}
      onLoad={() => setLoadedUrl(url)} onError={() => setFailedUrl(url)} />}
  </span>

  if (!viewable || view !== 'photo' || !url) return circle
  return <>
    <button type="button" aria-label="Ver foto de perfil" onClick={() => setViewing(true)}
      className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-900 focus-visible:ring-offset-2">
      {circle}
    </button>
    {viewing && <PhotoViewer url={url} onClosed={() => setViewing(false)} />}
  </>
}

/**
 * Fullscreen photo on the dark brand background. It closes with the X, a tap outside the photo, Esc, or the
 * browser/Android Back button: opening pushes a history entry, and every close path goes back through it.
 */
function PhotoViewer({ url, onClosed }: { url: string; onClosed: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const photo = useRef<HTMLImageElement>(null)
  const closed = useRef(onClosed)
  const dismissing = useRef(false)
  useEffect(() => { closed.current = onClosed }, [onClosed])

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (!isPhotoViewerEntry(window.history.state)) {
      window.history.pushState({ ...(window.history.state ?? {}), [PHOTO_VIEWER_STATE]: true }, '')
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
    if (isPhotoViewerEntry(window.history.state)) window.history.back()
    else closed.current()
  }

  return <dialog ref={dialog} aria-label="Foto de perfil"
    className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-[#120F18] p-0 text-white backdrop:bg-[#120F18]"
    onCancel={event => { event.preventDefault(); dismiss() }}
    onClick={event => { if (event.target !== photo.current) dismiss() }}>
    <div className="flex h-full w-full items-center justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(4rem,env(safe-area-inset-top))]">
      <img ref={photo} src={url} alt="Foto de perfil" className="max-h-full max-w-full select-none object-contain" draggable={false} />
    </div>
    <button type="button" aria-label="Cerrar foto" onClick={dismiss}
      className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] grid h-11 w-11 place-items-center rounded-full text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
      <X size={24} aria-hidden="true" />
    </button>
  </dialog>
}
