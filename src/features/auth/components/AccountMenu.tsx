import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { MoreVertical } from 'lucide-react'
import { ButtonLoadingContent } from '@/components/ui/button-loading-content'
import { useAuth } from '@/context/AuthContext'
import { accessChoices } from '@/features/auth/access-destination'
import { AddPlayerActivity, useAddClubActivity } from '@/features/auth/components/GoogleJourney'

export function AccountMenu({ player = false }: { player?: boolean }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [addPlayer, setAddPlayer] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const club: ReturnType<typeof useAddClubActivity> & { preview?: ReactNode } = useAddClubActivity()
  const previewRef = useRef<ReactNode>(club.preview)
  previewRef.current = club.preview
  const choices = accessChoices(user?.accessContexts)
  const hasPlayer = !user?.pendingPlayerProfile && choices.some(item => item.activity === 'PLAYER')
  const hasClub = choices.some(item => item.activity === 'CLUB')
  useEffect(() => {
    if (!open || club.preview) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    sheet.current?.querySelector<HTMLButtonElement>('button')?.focus()
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setOpen(false); return }
      if (event.key !== 'Tab' || !sheet.current) return
      const items = Array.from(sheet.current.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
      if (!items.length) return
      const first = items[0], last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', keydown)
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', keydown); if (!previewRef.current) trigger.current?.focus() }
  }, [open, club.preview])
  if (addPlayer) return createPortal(<div className="fixed inset-0 z-[100] overflow-auto"><AddPlayerActivity progress={user?.pendingPlayerProfile} onClose={() => setAddPlayer(false)} /></div>, document.body)
  const switchProfile = () => { setOpen(false); navigate('/auth/continue?account=1', { state: { fromAccountMenu: true, origin: location.pathname + location.search } }) }
  return <>
    <button ref={trigger} type="button" aria-label={player ? 'Opciones del perfil' : 'Mi cuenta'} aria-haspopup="dialog" aria-expanded={open}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" onClick={() => setOpen(true)}>
      {player ? <MoreVertical size={20} /> : <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-primary-500 text-xs font-medium text-dark-900">{user?.firstName?.[0]}{user?.lastName?.[0]}</span>}
    </button>
    {club.preview}
    {open && createPortal(<div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40" onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false) }}>
      <div ref={sheet} role="dialog" aria-modal="true" aria-label="Mi cuenta" className="max-h-[90dvh] w-full overflow-auto rounded-t-[24px] bg-[#fefefe] pb-[max(24px,env(safe-area-inset-bottom))] pt-3 text-[#120f18] shadow-lg">
        <div aria-hidden="true" className="flex h-5 items-center justify-center"><span className="h-1 w-10 rounded bg-[#d1d1d1]" /></div>
        {!player && <div className="space-y-1 break-words px-6 pb-5 pt-3"><p className="text-lg font-semibold leading-6">{user?.firstName} {user?.lastName}</p><p className="break-all text-sm leading-5 text-[#605e64]">{user?.email}</p>{user?.activeClub?.name && <p className="text-xs leading-4 text-[#605e64]">Administrando {user.activeClub.name}</p>}</div>}
        <div className="pt-2">
          {(player ? hasClub : hasPlayer) ? <button type="button" className="min-h-[52px] w-full px-6 py-3 text-left" onClick={switchProfile}>Cambiar de perfil</button> : <button type="button" disabled={club.busy} aria-busy={club.busy || undefined} aria-label={club.busy ? 'Registrando mi club' : undefined} className="min-h-[52px] w-full px-6 py-3 text-left" onClick={() => { if (player) club.addClub(); else { setOpen(false); setAddPlayer(true) } }}><ButtonLoadingContent loading={club.busy}>{player ? 'Registrar mi club' : user?.pendingPlayerProfile ? 'Continuar registro de jugador' : 'Crear perfil de jugador'}</ButtonLoadingContent></button>}
          {club.error && <p role="alert" className="px-6 text-sm text-red-700">{club.error}</p>}
          {user?.hasLocalPassword !== undefined && <button type="button" className="min-h-[52px] w-full px-6 py-3 text-left" onClick={() => { setOpen(false); navigate(user.hasLocalPassword ? '/app/settings/security/password' : '/forgot-password') }}>{user.hasLocalPassword ? 'Cambiar contraseña' : 'Crear contraseña'}</button>}
          <div className="mx-6 border-t border-[#e8e8e8]" />
          <button type="button" className="min-h-[52px] w-full px-6 py-3 text-left" onClick={() => { setOpen(false); navigate('/help') }}>Ayuda y soporte</button>
          <button type="button" className="min-h-[52px] w-full px-6 py-3 text-left text-[#d93d3d]" onClick={() => { setOpen(false); if (logout()) navigate('/login', { replace: true }) }}>Cerrar sesión</button>
        </div>
      </div>
    </div>, document.body)}
  </>
}
