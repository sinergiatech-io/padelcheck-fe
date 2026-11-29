import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ROUTES } from '@/lib/constants'
import { useAuth } from '@/context/AuthContext'
import { displayName } from '@/types/auth'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ClubBottomNav } from '@/features/club/category-policy/ClubBottomNav'
import { RegistrationBanner } from '@/features/auth/components/RegistrationShell'
import { findClubMembership } from '@/features/auth/access-destination'
import { AppTopbar } from '@/features/app/layout/components/AppTopbar'
import type { AccessContextSummary } from '@/types/auth'
import { useClubDashboard } from '../use-club-dashboard'
import add from '@/assets/club-dashboard/add.svg'
import check from '@/assets/club-dashboard/check.svg'
import clock from '@/assets/club-dashboard/clock.svg'
import error from '@/assets/club-dashboard/error.svg'
import trophy from '@/assets/club-dashboard/trophy.svg'

const sectionTitles: Record<string, string> = {
  [ROUTES.dashboard]: 'Dashboard',
  [ROUTES.tournaments]: 'Torneos',
  [ROUTES.categories]: 'Categorías',
  [ROUTES.players]: 'Jugadores',
  [ROUTES.pairs]: 'Parejas',
  [ROUTES.courts]: 'Canchas',
  [ROUTES.matches]: 'Partidos',
  [ROUTES.settings]: 'Configuración',
}

export function DashboardPage() {
  const { destination, user } = useAuth()
  if (destination?.kind !== 'club') return <LegacySectionPage />

  const clubId = destination.clubId
  const context = findClubMembership(user?.accessContexts, clubId)
  return <div className="flex h-dvh flex-col bg-[#f6f6f6] text-[#120f18]">
    <div className="bg-dark-900 pt-[env(safe-area-inset-top)]"><AppTopbar clubTitle="Dashboard" /></div>
    {user && context
      ? <ClubDashboard key={JSON.stringify([user.userId, clubId, context.membershipId])} clubId={clubId} userId={user.userId} context={context} />
      : <main className="mx-auto w-full max-w-xl px-4 pt-[27px]">
          <RegistrationBanner role="alert" title="El contexto del club no está disponible." />
        </main>}
  </div>
}

function ClubDashboard({ clubId, userId, context }: { clubId: string; userId: string; context: AccessContextSummary }) {
  const navigate = useNavigate()
  const dashboard = useClubDashboard(clubId, userId, context)
  const showCreate = dashboard.eventCount === 0 && dashboard.canCreate
  return <>
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 pb-4 pt-[27px]">
        {dashboard.effectivePlan && <Link to="/club/plan"
          aria-label={`Plan ${dashboard.effectivePlan.planCode} activo. Ver límites del plan`}
          className="block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
          <RegistrationBanner tone="success" icon={check} title={`Plan ${dashboard.effectivePlan.planCode} activo`} />
        </Link>}
        {dashboard.loading && <RegistrationBanner tone="info" icon={clock} title="Estamos cargando los datos de tu club." />}
        {dashboard.failed && <>
          <RegistrationBanner role="alert" icon={error} title="No pudimos actualizar los datos del club." />
          <Button variant="secondary" className="self-start" disabled={dashboard.fetching} onClick={() => void dashboard.refresh()}>Reintentar</Button>
        </>}
        {dashboard.eventCount === 0 && <section className={`flex min-h-[90px] flex-col items-center justify-center gap-1 rounded-2xl border border-[#dfdfdf] bg-[#fefefe] ${dashboard.effectivePlan && !dashboard.loading && !dashboard.failed ? 'mt-[30px]' : ''}`}>
          <img src={trophy} alt="" width="24" height="24" />
          <h2 className="text-sm font-medium leading-5 text-[#605e64]">{dashboard.showWelcome ? 'Tu club ya está listo.' : 'Todavía no hay torneos.'}</h2>
          {showCreate && <p className="w-[167px] text-xs leading-4 text-[#929195]">Creá tu primer torneo para empezar.</p>}
        </section>}
      </div>
    </main>
    {showCreate && <footer className="mx-auto w-full max-w-xl px-4 pb-4">
      <Button asChild className="h-12 w-full gap-2 rounded-[8px] pl-2 pr-4"><Link to="/club/events/new"><img src={add} width="24" height="24" alt="" />Crear torneo</Link></Button>
    </footer>}
    <ClubBottomNav selectedLabel="Dashboard" onDashboard={() => {}} onClub={() => navigate('/club/settings')} />
  </>
}

function LegacySectionPage() {
  const { user } = useAuth()
  const location = useLocation()
  const path = location.pathname
  const title = sectionTitles[path] ?? 'Dashboard'

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-h2 text-dark-900">{title}</h1>
        <Badge variant="neutral">En construcción</Badge>
      </div>
      <p className="mt-1 text-body-sm text-dark-700">
        Bienvenido, {displayName(user) || user?.email}. Esta sección está en construcción.
      </p>
      <Card className="mt-8 shadow-card">
        <CardHeader>
          <CardTitle className="text-h4">Placeholder</CardTitle>
          <CardDescription>
            Contenido de <strong className="text-dark-900">{title}</strong> — placeholder para
            desarrollo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center text-body-sm text-dark-700">
            Próximamente: listados y formularios con el UI Kit.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
