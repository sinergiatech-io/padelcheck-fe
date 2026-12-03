import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { API_BASE } from '@/lib/constants'
import { FullscreenImageViewer } from '@/components/media/FullscreenImageViewer'
import { avatarInitials, avatarSource, avatarView } from './profile-avatar'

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
    {viewing && <FullscreenImageViewer url={url} label="Foto de perfil" closeLabel="Cerrar foto" onClosed={() => setViewing(false)} />}
  </>
}
