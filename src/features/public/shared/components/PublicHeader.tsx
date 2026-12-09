import { NavLink } from 'react-router-dom'
import { ROUTES } from '@/lib/constants'
import { PublicLogo, PublicNavigationLinks, ResponsivePublicHeader } from './ResponsivePublicShell'

export function PublicHeader() {
  return (
    <header className="public-site-header bg-dark-900 text-[#FEFEFE]">
      <ResponsivePublicHeader />
      <div className="public-site-container hidden h-20 items-center justify-between gap-4 lg:flex">
        <PublicLogo />
        <nav aria-label="Navegación principal" className="public-site-nav">
          <PublicNavigationLinks />
        </nav>
        <div className="public-site-nav">
          <NavLink to={ROUTES.login}>Iniciar sesión</NavLink>
          <NavLink to={ROUTES.publicTournaments}>Entrar como invitado</NavLink>
        </div>
      </div>
    </header>
  )
}
