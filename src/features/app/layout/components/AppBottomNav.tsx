import { NavLink } from 'react-router-dom'
import {
  BOTTOM_NAV_ICON_SIZE,
  BottomNavEventsIcon,
  BottomNavPlayersIcon,
  BottomNavProfileIcon,
  BottomNavTournamentsIcon,
} from '@/components/icons/BottomNavIcons'
import { ROUTES } from '@/lib/constants'
import { cn } from '@/lib/utils'
import styles from './AppBottomNav.module.css'

const navItems = [
  { to: ROUTES.events, label: 'Eventos', Icon: BottomNavEventsIcon },
  { to: ROUTES.myTournaments, label: 'Mis Torneos', Icon: BottomNavTournamentsIcon },
  { to: ROUTES.players, label: 'Jugadores', Icon: BottomNavPlayersIcon },
  { to: ROUTES.settings, label: 'Perfil', Icon: BottomNavProfileIcon },
] as const

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-3',
    isActive ? 'text-primary-500' : 'text-[#fafaeb]',
  )

export function AppBottomNav({ eventsActive = false, inline = false }: { eventsActive?: boolean; inline?: boolean }) {
  return (
    <nav aria-label="Navegación del jugador" className={cn('bg-dark-900', inline ? 'shrink-0' : 'fixed inset-x-0 bottom-0 z-40')}>
      <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-1">
        {navItems.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => linkClass({ isActive: isActive || (eventsActive && to === ROUTES.events) })} end={to !== ROUTES.events && to !== ROUTES.players}>
            <Icon color="currentColor" size={BOTTOM_NAV_ICON_SIZE} />
            <span className={cn(styles.label, 'max-w-full truncate text-caption')}>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
