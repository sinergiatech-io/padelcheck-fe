import { NavLink } from 'react-router-dom'
import { ROUTES } from '@/lib/constants'
import { PublicLogo, PublicNavigationLinks } from './ResponsivePublicShell'

const legalLinks = [
  { to: '/condiciones-del-servicio', label: 'Condiciones del Servicio' },
  { to: '/privacidad', label: 'Política de Privacidad' },
]

export function PublicFooter() {
  return (
    <footer className="public-site-footer bg-[#08060A] text-[#FEFEFE]">
      <div className="public-site-container">
        <div className="public-footer-main">
          <PublicLogo size={52} />
          <nav aria-label="Navegación del pie" className="public-site-nav">
            <PublicNavigationLinks />
            <NavLink to={ROUTES.login}>Iniciar sesión</NavLink>
          </nav>
        </div>
        <nav aria-label="Información legal" className="public-footer-legal">
          {legalLinks.map(({ to, label }) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
      </div>
    </footer>
  )
}
