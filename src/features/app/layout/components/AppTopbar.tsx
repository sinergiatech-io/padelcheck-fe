import { useAuth } from '@/context/AuthContext'
import { displayName } from '@/types/auth'
import { useLocation, useNavigate } from 'react-router-dom'
import { ROUTES } from '@/lib/constants'
import { ArrowBackIcon } from '@/components/icons/NavigationIcons'
import { LogOut, Menu, User } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { eventsMockService } from '@/features/app/events/api/events.mock'
import { accessError, useDiscoveredEvent } from '@/features/app/events/api/events.api'
import { getEventBackPath, getEventIdFromAppPath } from '@/features/app/events/event-route'

export type AppTopbarProps = {
  onOpenSidebar?: () => void
  clubTitle?: string
}

export function AppTopbar({ onOpenSidebar, clubTitle }: AppTopbarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const isEventsRoute = location.pathname.startsWith('/app/events')
  const isMyTournamentsRoute = location.pathname.startsWith('/app/my-tournaments')
  const isClubPlayersRoute = location.pathname === '/club/players'
  const clubHeader = Boolean(clubTitle) || isClubPlayersRoute
  const isPlayersRoute = isClubPlayersRoute || location.pathname === '/app/players'
  const isLocationPicker = location.pathname === '/app/events/location'
  const darkHeader = isEventsRoute || isMyTournamentsRoute || isPlayersRoute || clubHeader
  const eventId = getEventIdFromAppPath(location.pathname)
  const basicDetail = !!eventId && location.pathname.replace(/\/$/, '') === ROUTES.events + '/' + eventId
  const realEvent = useDiscoveredEvent(basicDetail ? eventId ?? undefined : undefined)
  const [eventTitle, setEventTitle] = useState<string | null>(null)

  useEffect(() => {
    if (!eventId || basicDetail) {
      setEventTitle(null)
      return
    }
    eventsMockService.getEvent(eventId).then((event) => setEventTitle(event?.title ?? null))
  }, [eventId, basicDetail])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    logout()
    navigate(ROUTES.home)
    setOpen(false)
  }

  const showEventContextHeader = Boolean(eventId)
  const showLocationHeader = isLocationPicker

  return (
    <header
      className={cn(
        'sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4 md:px-6',
        darkHeader ? 'border-dark-900 bg-dark-900 text-surface' : 'border-divider bg-surface',
        location.pathname === ROUTES.events && 'h-12 md:h-14',
        clubTitle && 'h-12 border-0',
        isClubPlayersRoute && 'h-11 border-0',
      )}
    >
      <div className={cn('flex min-w-0 flex-1 items-center gap-2', (showEventContextHeader || showLocationHeader) && 'gap-3')}>
        {clubTitle ? <h1 className="truncate text-xl font-bold leading-7">{clubTitle}</h1> : showEventContextHeader ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 text-surface hover:bg-dark-800"
              aria-label="Volver"
              onClick={() => navigate(getEventBackPath(location.pathname))}
            >
              <ArrowBackIcon size={20} color="#FFFFFF" />
            </Button>
            <span className="truncate text-h3 font-semibold text-surface">
              {basicDetail ? (!accessError(realEvent.error) && realEvent.data?.title) || 'Evento' : eventTitle ?? '…'}
            </span>
          </>
        ) : showLocationHeader ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 text-surface hover:bg-dark-800"
              aria-label="Volver"
              onClick={() => navigate(ROUTES.events)}
            >
              <ArrowBackIcon size={20} color="#FFFFFF" />
            </Button>
            <span className="truncate text-h3 font-bold text-surface">Ubicación</span>
          </>
        ) : isMyTournamentsRoute ? (
          <span className="text-h3 font-bold text-surface">Mis Torneos</span>
        ) : isPlayersRoute ? (
          <span className="text-h3 font-bold text-surface">Jugadores</span>
        ) : isEventsRoute ? (
          <span className="text-h3 font-semibold text-surface">Eventos</span>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 md:hidden"
            aria-label="Abrir navegación"
            onClick={onOpenSidebar}
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}
      </div>
      {!showEventContextHeader && !showLocationHeader && (
        <div className="relative shrink-0" ref={ref}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Mi cuenta"
            aria-expanded={open}
            className={cn('gap-2 px-2 font-normal text-dark-800', darkHeader && 'text-surface hover:bg-dark-800', clubHeader && 'h-11 min-w-11 px-1')}
            onClick={() => setOpen((o) => !o)}
          >
            <div className={cn('flex h-8 w-8 items-center justify-center rounded-full bg-divider', darkHeader && 'bg-dark-800', clubHeader && 'bg-primary-500 text-dark-900')}>
              {clubHeader ? <span aria-hidden className="text-xs font-medium">{user?.firstName?.[0]}{user?.lastName?.[0]}</span>
                : <User className={cn('h-4 w-4 text-dark-700', darkHeader && 'text-surface')} />}
            </div>
            <span className={cn('hidden max-w-[12rem] truncate font-medium', !clubHeader && 'md:inline')}>
              {displayName(user) || user?.email}
            </span>
          </Button>
          <div
            className={cn(
              'absolute right-0 top-full z-50 mt-1 w-48 rounded-md border border-divider bg-surface py-1 shadow-lg',
              !open && 'hidden',
            )}
          >
            <div className="border-b border-divider px-3 py-2 text-caption text-dark-700">{user?.email}</div>
            <Button type="button" variant="ghost" className="h-auto w-full justify-start rounded-none px-3 py-2" onClick={() => { setOpen(false); navigate("/auth/continue?account=1", { state: { fromAccountMenu: true } }) }}>
              Mi cuenta
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-auto w-full justify-start gap-2 rounded-none px-3 py-2 font-normal text-dark-800 hover:bg-background"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
