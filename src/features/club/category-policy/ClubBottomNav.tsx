import { useNavigate } from 'react-router-dom'
import { useClubBackdrop } from '@/lib/page-backdrop'
import dashboardIcon from '@/assets/category-policy/nav-dashboard.svg'
import eventsIcon from '@/assets/category-policy/nav-events.svg'
import eventsActive from '@/assets/club-events/nav-events-active.svg'
import clubInactiveForEvents from '@/assets/club-events/nav-club.svg'
import playersIcon from '@/assets/category-policy/nav-players.svg'
import clubIcon from '@/assets/category-policy/nav-club.svg'
import dashboardActiveIcon from '@/assets/club-dashboard/nav-dashboard.svg'
import clubInactiveForDashboard from '@/assets/club-dashboard/nav-club.svg'
import playersActiveIcon from '@/assets/player-profile/nav-players-active.svg'
import playersClubIcon from '@/assets/player-profile/nav-club-inactive.svg'

interface ClubBottomNavProps {
  onDashboard: () => void
  onClub: () => void
  onEvents?: () => void
  onPlayers?: () => void
  busy?: boolean
  selectedLabel?: 'Dashboard' | 'Eventos' | 'Jugadores' | 'Mi Club'
}

/** Shared navigation across the authenticated club area. It also keeps the document backdrop dark behind it. */
export function ClubBottomNav({ onDashboard, onClub, onEvents, onPlayers, busy, selectedLabel = 'Mi Club' }: ClubBottomNavProps) {
  const navigate = useNavigate()
  useClubBackdrop()
  const items = [
    { label: 'Dashboard', icon: selectedLabel === 'Dashboard' ? dashboardActiveIcon : dashboardIcon, onPress: onDashboard },
    { label: 'Eventos', icon: selectedLabel === 'Eventos' ? eventsActive : eventsIcon, onPress: onEvents ?? (() => navigate('/club/events')) },
    { label: 'Jugadores', icon: selectedLabel === 'Jugadores' ? playersActiveIcon : playersIcon, onPress: onPlayers ?? (() => navigate('/club/players')) },
    { label: 'Mi Club', icon: selectedLabel === 'Dashboard' ? clubInactiveForDashboard : selectedLabel === 'Jugadores' ? playersClubIcon : selectedLabel === 'Eventos' ? clubInactiveForEvents : clubIcon, onPress: onClub },
  ]
  return (
    <nav aria-label="Navegación del club" className="shrink-0 bg-dark-900 pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex h-16 w-full max-w-xl items-center justify-between px-4 py-1">
        {items.map(item => <button key={item.label} type="button" disabled={busy || !item.onPress}
          aria-current={item.label === selectedLabel ? 'page' : undefined} onClick={item.onPress}
          className={`flex h-14 shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-normal leading-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${item.label === selectedLabel ? 'text-primary-500' : 'text-[#FAFAEB]'}`}>
          <img src={item.icon} alt="" width={19.9832} height={19.9832} className="shrink-0" />
          <span>{item.label}</span>
        </button>)}
      </div>
    </nav>
  )
}
