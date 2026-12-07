import { useEffect, useId, useRef, useState } from 'react'
import logo from '@/assets/auth/logo.png'
import closeIcon from '@/assets/landing/close.svg'
import menuIcon from '@/assets/landing/menu.svg'
import { HOME_QUESTIONS_ID, ROUTES } from '@/lib/constants'

const links = [
  { to: ROUTES.home, label: 'Inicio' },
  { to: ROUTES.pricing, label: 'Planes' },
  { to: `/#${HOME_QUESTIONS_ID}`, label: 'Preguntas de la página de inicio' },
  { to: ROUTES.login, label: 'Iniciar sesión' },
]

const legalLinks = [
  { to: '/condiciones-del-servicio', label: 'Condiciones del Servicio' },
  { to: '/privacidad', label: 'Política de Privacidad' },
]

const focus = 'rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500'
const gutters = 'px-4 md:px-8'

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
    <header className="landing-responsive bg-dark-900 text-[#FEFEFE] lg:hidden">
      <div className={`flex h-20 items-center justify-between gap-2 ${gutters}`}>
        <a href={ROUTES.home} aria-label="Padel Check, inicio" className={focus}>
          <img src={logo} alt="" width="56" height="55" />
        </a>
        <div className="flex items-center gap-2">
          <a href={ROUTES.login} className={`flex h-11 items-center px-3 text-sm font-medium hover:underline ${focus}`}>
            Iniciar sesión
          </a>
          <button
            ref={trigger}
            type="button"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen(!open)}
            className={`grid size-11 shrink-0 place-items-center hover:bg-white/10 ${focus}`}
          >
            <img src={open ? closeIcon : menuIcon} alt="" width="24" height="24" />
          </button>
        </div>
      </div>
      <nav id={menuId} aria-label="Navegación pública" hidden={!open} className={`py-4 ${gutters}`}>
        <ul className="space-y-2">
          {links.map(({ to, label }) => (
            <li key={to}>
              <a
                href={to}
                aria-current={to === ROUTES.home ? 'page' : undefined}
                onClick={() => setOpen(false)}
                className={`flex min-h-11 items-center px-3 text-sm font-medium hover:bg-white/10 md:justify-center md:text-center ${focus}`}
              >
                {label}
              </a>
            </li>
          ))}
          <li className="md:hidden"><a href="/tournaments" onClick={() => setOpen(false)} className="flex min-h-11 items-center justify-center rounded-lg bg-white/10 px-3 text-sm font-medium">Entrar como invitado</a></li>
        </ul>
      </nav>
    </header>
  )
}

export function ResponsivePublicFooter() {
  return (
    <footer className={`landing-responsive bg-[#08060A] py-10 text-[#FEFEFE] lg:hidden ${gutters}`}>
      <a href={ROUTES.home} aria-label="Padel Check, inicio" className={`inline-block ${focus}`}>
        <img src={logo} alt="" width="52" height="51" />
      </a>
      <nav aria-label="Enlaces del pie" className="mt-8">
        <ul className="space-y-1">
          {[...links, ...legalLinks].map(({ to, label }) => (
            <li key={to}>
              <a href={to} className={`flex min-h-6 items-center justify-between gap-4 text-sm font-medium hover:underline ${focus}`}>
                {label}
                <span aria-hidden="true" className="h-0.5 w-5 shrink-0 bg-primary-500" />
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  )
}
