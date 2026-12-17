import { useLocation, useNavigate } from 'react-router-dom'
import { ROUTES } from '@/lib/constants'
import { ArrowBackIcon } from '@/components/icons/NavigationIcons'
import { AccountMenu } from '@/features/auth/components/AccountMenu'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useDiscoveredEvent } from '@/features/app/events/api/events.api'
import { getEventBackPath, getEventIdFromAppPath } from '@/features/app/events/event-route'

export type AppTopbarProps = {
  /** @deprecated The player shell no longer has a sidebar; kept so club callers compile unchanged. */
  onOpenSidebar?: () => void
  clubTitle?: string
}

export function AppTopbar({ clubTitle }: AppTopbarProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const isEventsRoute = location.pathname.startsWith('/app/events')
  const isMyTournamentsRoute = location.pathname.startsWith('/app/my-tournaments')
  const isClubPlayersRoute = location.pathname === '/club/players'
  const clubHeader = Boolean(clubTitle) || isClubPlayersRoute
  const isPlayersRoute = isClubPlayersRoute || location.pathname === '/app/players'
  const isLocationPicker = location.pathname === '/app/events/location'
  const darkHeader = true
  const eventId = getEventIdFromAppPath(location.pathname)
  const realEvent = useDiscoveredEvent(eventId ?? undefined)

  const showEventContextHeader = Boolean(eventId)
  const showLocationHeader = isLocationPicker

  return (
    <header
      className={cn(
        'sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4 md:px-6',
        darkHeader ? 'border-dark-900 bg-dark-900 text-surface' : 'border-divider bg-surface',
        clubHeader && 'border-0',
      )}
    >
      <div className={cn('flex min-w-0 flex-1 items-center gap-2', showLocationHeader && 'gap-3')}>
        {clubTitle ? <h1 className="truncate text-xl font-bold leading-7">{clubTitle}</h1> : showEventContextHeader ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="relative w-10 shrink-0 text-surface after:absolute after:-inset-1 hover:bg-dark-800 [&_svg]:size-5"
              aria-label="Volver"
              onClick={() => navigate(getEventBackPath(location.pathname))}
            >
              <ArrowBackIcon size={20} color="#FFFFFF" />
            </Button>
            <h1 className="truncate text-xl font-bold leading-7 text-surface">
              {realEvent.data?.title ?? 'Detalle del evento'}
            </h1>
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
          <span className="text-h3 font-bold text-surface">Padel Check</span>
        )}
      </div>
      {!showEventContextHeader && !showLocationHeader && (
        <AccountMenu />
      )}
    </header>
  )
}
