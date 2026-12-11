import { useEffect, useRef } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { clubDashboardAccessPath, completedClubChoice } from '@/features/auth/access-destination'
import { RegistrationBanner } from '@/features/auth/components/RegistrationShell'
import clock from '@/assets/club-dashboard/clock.svg'
import error from '@/assets/club-dashboard/error.svg'
import warning from '@/assets/club-dashboard/warning.svg'

export function ClubDashboardAccessPage() {
  const { clubId = '' } = useParams()
  const navigate = useNavigate()
  const { phase, user, destination, chooseContext, retryValidation, logout } = useAuth()
  const attempted = useRef(false)
  const choice = phase === 'ready' ? completedClubChoice(user?.accessContexts, clubId) : undefined
  const selected = !!choice && destination?.kind === 'club' && destination.clubId === clubId
  const checking = phase === 'checking' || !!choice || (phase === 'ready' && !attempted.current)

  useEffect(() => {
    if (phase !== 'ready') return
    if (choice && !selected) chooseContext(choice.key)
    else if (!choice && !attempted.current) {
      attempted.current = true
      retryValidation()
    }
  }, [choice, chooseContext, phase, retryValidation, selected])

  if (selected) return <Navigate to="/app" replace />

  const accessPath = clubDashboardAccessPath(clubId) ?? '/club-dashboard-access/unavailable'
  const sessionRequired = phase === 'anonymous'
  return <div className="flex min-h-dvh flex-col bg-[#f6f6f6] text-[#120f18]">
    <header className="bg-[#120f18] pt-[env(safe-area-inset-top)] text-[#fefefe]">
      <h1 className="mx-auto flex h-14 max-w-xl items-center px-4 text-xl font-bold leading-7">Dashboard</h1>
    </header>
    <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-[27px]">
      {checking ? <RegistrationBanner tone="info" icon={clock} title="Estamos preparando el acceso a tu club." />
        : sessionRequired ? <RegistrationBanner tone="warning" icon={warning} title="Iniciá sesión para acceder a tu club." />
          : <RegistrationBanner role="alert" icon={error} title="No pudimos abrir el dashboard." detail="La configuración de tu club está guardada." />}
    </main>
    {!checking && <footer className="mx-auto flex w-full max-w-xl flex-col gap-2 px-4 pb-20 pt-4">
      <Button className="h-12" onClick={sessionRequired
        ? () => navigate(`/login?returnUrl=${encodeURIComponent(accessPath)}`, { replace: true })
        : retryValidation}>{sessionRequired ? 'Iniciar sesión' : 'Reintentar'}</Button>
      {phase === 'ready' && <Button variant="ghost" onClick={() => logout()}>Ingresar con otra cuenta</Button>}
    </footer>}
  </div>
}
