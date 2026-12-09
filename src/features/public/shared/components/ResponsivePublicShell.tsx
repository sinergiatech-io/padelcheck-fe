import { useEffect, useId, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import logo from '@/assets/auth/logo.png'
import closeIcon from '@/assets/landing/close.svg'
import menuIcon from '@/assets/landing/menu.svg'
import { HOME_QUESTIONS_ID, ROUTES } from '@/lib/constants'
import './public-shell.css'

const homeQuestions = ROUTES.home + '#' + HOME_QUESTIONS_ID

const publicNavigation = [
  { to: ROUTES.home, label: 'Inicio' },
  { to: ROUTES.pricing, label: 'Planes' },

]

export function PublicNavigationLinks() {
  return (
    <>
      {publicNavigation.map(({ to, label }) => <NavLink key={to} to={to} end>{label}</NavLink>)}
      <Link className="public-faq-summary" to={homeQuestions}>Preguntas frecuentes</Link>
      <span role="link" aria-disabled="true" className="public-site-nav-pending">Preguntas frecuentes</span>
    </>
  )
}

export function PublicLogo({ size = 56 }: { size?: number }) {
  return (
    <Link to={ROUTES.home} aria-label="Padel Check, inicio" className="inline-block shrink-0">
      <img src={logo} alt="" width={size} height={Math.round(size * 55 / 56)} />
    </Link>
  )
}

export function ResponsivePublicHeader() {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    function onEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('keydown', onEscape)
    return () => document.removeEventListener('keydown', onEscape)
  }, [open])

  return (
    <div className="lg:hidden">
      <div className="public-site-container flex h-20 items-center justify-between gap-2">
        <PublicLogo />
        <div className="flex items-center gap-2">
          <Link to={ROUTES.login} className="flex h-11 items-center px-3 text-sm font-medium hover:underline">
            Iniciar sesión
          </Link>
          <button
            ref={trigger}
            type="button"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen(current => !current)}
            className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/10"
          >
            <img src={open ? closeIcon : menuIcon} alt="" width="24" height="24" />
          </button>
        </div>
      </div>
      <nav id={menuId} aria-label="Navegación principal" hidden={!open} className="public-site-container py-4">
        <ul className="space-y-2">
          {[...publicNavigation, { to: homeQuestions, label: 'Preguntas frecuentes' }, { to: ROUTES.publicTournaments, label: 'Entrar como invitado' }].map(({ to, label }) => (
            <li key={to}>
              <NavLink to={to} end aria-current={to === homeQuestions ? false : 'page'} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium hover:bg-white/10">
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
