import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { createBrowserRouter, createRoutesFromElements, Navigate, Outlet, Route, RouterProvider, useLocation, useMatches, useSearchParams } from 'react-router-dom'
import { pageHead } from '@/lib/marketing-seo'
import { NotFoundPage, notFoundTitle } from './NotFoundPage'
import { useAuth } from '@/context/AuthContext'
import { ROUTES } from '@/lib/constants'
import PublicLayout from '@/features/public/shared/layouts/PublicLayout'
import AppLayout from '@/features/app/layout/AppLayout'
import { LandingPage } from '@/features/public/landing/pages/LandingPage'
import { PricingPage } from '@/features/public/pricing/pages/PricingPage'
import { FaqPage } from '@/features/public/faq/pages/FaqPage'
import { acceptedReturnPath } from '@/features/auth/access-destination'
import { GoogleVerifyEmailPage } from '@/features/auth/components/GoogleJourney'
import { readGoogleClubDraft } from '@/features/club-onboarding/google-club-draft'
import { PlayerPublicationPage } from '@/features/auth/PlayerPublicationPage'
import { ProtectedRoute } from './ProtectedRoute'
import { ReportNotice } from '@/features/help/ReportNotice'
import { HelpPage } from '@/features/help/HelpPage'
import { StartupReady, StartupRouteError } from '@/features/startup/StartupReady'

const CategoryPolicyPage = lazy(() =>
  import('@/features/club/category-policy/CategoryPolicyPage').then(module => ({ default: module.CategoryPolicyPage })),
)
const ClubPlayerProfilePage = lazy(() =>
  import('@/features/club/player-profile/ClubPlayerProfilePage').then(module => ({ default: module.ClubPlayerProfilePage })),
)
const ClubPlayersPage = lazy(() =>
  import('@/features/club/linked-players/ClubPlayersPage').then(module => ({ default: module.ClubPlayersPage })),
)
const ClubVenuesPage = lazy(() =>
  import('@/features/club/venues/ClubVenuesPage').then(module => ({ default: module.ClubVenuesPage })),
)
const MyClubPage = lazy(() =>
  import('@/features/club/venues/ClubVenuesPage').then(module => ({ default: module.MyClubPage })),
)
const ClubPlanPage = lazy(() =>
  import('@/features/club/plan/ClubPlanPage').then(module => ({ default: module.ClubPlanPage })),
)
const CheckoutReturnPage = lazy(() =>
  import('@/features/club/plan/CheckoutReturnPage').then(module => ({ default: module.CheckoutReturnPage })),
)
const ClubInfoPage = lazy(() =>
  import('@/features/club/profile/ClubInfoPage').then(module => ({ default: module.ClubInfoPage })),
)
const DirectClubPlayerPage = lazy(() =>
  import('@/features/club/direct-players/DirectClubPlayerPage').then(module => ({ default: module.DirectClubPlayerPage })),
)
const ClubSportSettingsPage = lazy(() =>
  import('@/features/club/profile/ClubSportSettingsPage').then(module => ({ default: module.ClubSportSettingsPage })),
)
const ClubPublicProfilePage = lazy(() =>
  import('@/features/club/profile/ClubPublicProfilePage').then(module => ({ default: module.ClubPublicProfilePage })),
)
const RankingPage = lazy(() =>
  import('@/features/ranking/RankingPage').then(module => ({ default: module.RankingPage })),
)
const RankingSettingsPage = lazy(() =>
  import('@/features/ranking/RankingSettingsPage').then(module => ({ default: module.RankingSettingsPage })),
)
const PublicEventsPage = lazy(() =>
  import('@/features/public-tournaments/PublicTournamentsPage').then(module => ({ default: module.PublicEventsPage })),
)
const PublicTournamentPage = lazy(() =>
  import('@/features/public-tournaments/PublicTournamentsPage').then(module => ({ default: module.PublicTournamentPage })),
)
const ContinuePage = lazy(() =>
  import('@/features/auth/pages/ContinuePage').then(module => ({ default: module.ContinuePage })),
)
const RecoveryPage = lazy(() =>
  import('@/features/auth/pages/RecoveryPage').then(module => ({ default: module.RecoveryPage })),
)
const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then(module => ({ default: module.LoginPage })),
)
const ClubRegisterPage = lazy(() =>
  import('@/features/club-onboarding/ClubRegisterPage').then(module => ({ default: module.ClubRegisterPage })),
)
const PlayerRegisterPage = lazy(() =>
  import('@/features/auth/pages/PlayerRegisterPage').then(module => ({ default: module.PlayerRegisterPage })),
)
const SessionUnverifiedPage = lazy(() =>
  import('@/features/auth/pages/SessionUnverifiedPage').then(module => ({ default: module.SessionUnverifiedPage })),
)
const MyTournamentsPage = lazy(() =>
  import('@/features/app/my-tournaments/pages/MyTournamentsPage').then(module => ({ default: module.MyTournamentsPage })),
)
const PlayersPage = lazy(() =>
  import('@/features/app/players/PlayersPage').then(module => ({ default: module.PlayersPage })),
)
const PlayerHistoryPage = lazy(() =>
  import('@/features/app/player-profile/ProfilePage').then(module => ({ default: module.PlayerHistoryPage })),
)
const PlayerProfilePage = lazy(() =>
  import('@/features/app/player-profile/ProfilePage').then(module => ({ default: module.PlayerProfilePage })),
)
const TournamentResultsPage = lazy(() =>
  import('@/features/app/player-profile/ProfilePage').then(module => ({ default: module.TournamentResultsPage })),
)
const EditProfilePage = lazy(() =>
  import('@/features/app/player-profile/ProfileForms').then(module => ({ default: module.EditProfilePage })),
)
const SecurityPage = lazy(() =>
  import('@/features/app/player-profile/ProfileForms').then(module => ({ default: module.SecurityPage })),
)
const DashboardPage = lazy(() =>
  import('@/features/app/dashboard/pages/DashboardPage').then(module => ({ default: module.DashboardPage })),
)
const ClubDashboardAccessPage = lazy(() =>
  import('@/features/app/dashboard/pages/ClubDashboardAccessPage').then(module => ({ default: module.ClubDashboardAccessPage })),
)
const DesignSystemPage = lazy(() =>
  import('@/features/design-system/pages/DesignSystemPage').then(module => ({ default: module.DesignSystemPage })),
)
const ClubEventsPage = lazy(() =>
  import('@/features/club/events/ClubEventsPage').then(module => ({ default: module.ClubEventsPage })),
)
const EventsListPage = lazy(() =>
  import('@/features/app/events/pages/EventsListPage').then(module => ({ default: module.EventsListPage })),
)
const EventsLocationPage = lazy(() =>
  import('@/features/app/events/pages/EventsLocationPage').then(module => ({ default: module.EventsLocationPage })),
)
const EventDetailPage = lazy(() =>
  import('@/features/app/events/pages/EventDetailPage').then(module => ({ default: module.EventDetailPage })),
)
const EventCategoryLayout = lazy(() =>
  import('@/features/app/events/pages/EventCategoryLayout').then(module => ({ default: module.EventCategoryLayout })),
)
const EventCategoryDefaultRedirect = lazy(() =>
  import('@/features/app/events/pages/EventCategoryTabPage').then(module => ({ default: module.EventCategoryDefaultRedirect })),
)
const EventCategoryTabPage = lazy(() =>
  import('@/features/app/events/pages/EventCategoryTabPage').then(module => ({ default: module.EventCategoryTabPage })),
)
const LegacyEventEnrollRedirect = lazy(() =>
  import('@/features/app/events/pages/EventCategoryTabPage').then(module => ({ default: module.LegacyEventEnrollRedirect })),
)
const LegacyEventTabRedirect = lazy(() =>
  import('@/features/app/events/pages/EventCategoryTabPage').then(module => ({ default: module.LegacyEventTabRedirect })),
)
const EventCategoryEnrollPage = lazy(() =>
  import('@/features/app/events/pages/EventCategoryEnrollPage').then(module => ({ default: module.EventCategoryEnrollPage })),
)
const OwnerPlayerPublicationPage = lazy(() =>
  import('@/features/owner/OwnerPlayerPublicationPage').then(module => ({ default: module.OwnerPlayerPublicationPage })),
)
const PilotLegalPage = lazy(() =>
  import('@/features/public/PilotLegalPage').then(module => ({ default: module.PilotLegalPage })),
)
const OwnerBillingPage = lazy(() =>
  import('@/features/owner/OwnerBillingPage').then(module => ({ default: module.OwnerBillingPage })),
)
const OwnerCatalogPage = lazy(() =>
  import('@/features/owner/OwnerCatalogPage').then(module => ({ default: module.OwnerCatalogPage })),
)
const OwnerGate = lazy(() =>
  import('@/features/owner/OwnerGate').then(module => ({ default: module.OwnerGate })),
)
const OwnerNoticesPage = lazy(() =>
  import('@/features/owner/OwnerNoticesPage').then(module => ({ default: module.OwnerNoticesPage })),
)
const OwnerPaymentSettingsPage = lazy(() =>
  import('@/features/owner/OwnerPaymentSettingsPage').then(module => ({ default: module.OwnerPaymentSettingsPage })),
)

function ContinueRoute() {
  const [params] = useSearchParams()
  const { phase, destination } = useAuth()
  if (phase === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#120F18]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#C9CF38] border-t-transparent" />
      </div>
    )
  }
  if (phase === 'unverified') return <SessionUnverifiedPage />
  if (phase !== 'ready' || !destination) return <Navigate to={ROUTES.login} replace />
  if (destination.kind !== 'continue' && params.get('account') !== '1') {
    return <Navigate to={acceptedReturnPath('web', destination, null)} replace />
  }
  return <StartupReady><ContinuePage /></StartupReady>
}

function RedirectIfAuthenticated({ children }: { children: React.ReactNode }) {
  const [params] = useSearchParams()
  const { isAuthenticated, isLoading, destination, phase, user } = useAuth()
  if (phase === 'unverified') return <SessionUnverifiedPage />
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
      </div>
    )
  }
  if (isAuthenticated && user?.platformRole === 'SUPER_ADMIN') {
    return <Navigate to="/owner" replace />
  }
  if (isAuthenticated && destination) {
    return <Navigate to={acceptedReturnPath('web', destination, params.get('returnUrl'))} replace />
  }
  return <StartupReady>{children}</StartupReady>
}

/** Club wizard entry: anonymous visitors and PENDING club admins stay; every other authenticated user goes to their destination. */
function ClubRegisterGate() {
  const location = useLocation()
  const { isAuthenticated, isLoading, destination, phase, user } = useAuth()
  const settled = useRef(false)
  if (phase === 'unverified') return <SessionUnverifiedPage />
  if (isLoading && !settled.current) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#120F18]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#C9CF38] border-t-transparent" />
      </div>
    )
  }
  if (isAuthenticated && user?.platformRole === 'SUPER_ADMIN') return <Navigate to="/owner" replace />
  const pending = isAuthenticated && destination?.kind === 'continue' && destination.reason === 'pending-setup'
  const googleDraft = readGoogleClubDraft()
  if (isAuthenticated && destination && !pending && !settled.current && !googleDraft) {
    return <Navigate to={acceptedReturnPath('web', destination, null)} replace />
  }
  settled.current = true
  // Google can navigate to this same route with a newly stored continuation.
  return <StartupReady><ClubRegisterPage key={googleDraft ? location.key : undefined} bearer={pending} /></StartupReady>
}
function RouteMetadata() {
  const { pathname } = useLocation()
  const missing = useMatches().some(match => match.id === 'not-found')
  useLayoutEffect(() => {
    if (missing) {
      document.head.querySelectorAll('[data-marketing-seo]').forEach(node => node.remove())
      const previous = document.title
      document.title = notFoundTitle
      const robots = document.createElement('meta')
      robots.name = 'robots'
      robots.content = 'noindex'
      document.head.append(robots)
      return () => {
        robots.remove()
        document.title = previous
      }
    }
    if (import.meta.env.VITE_APP_ENV !== 'production') return
    const head = pageHead(pathname)
    document.head.querySelectorAll('[data-marketing-seo]').forEach(node => node.remove())
    // Only parse markup from the same static catalog used by the production build.
    const template = document.createElement('template')
    template.innerHTML = head
    document.title = template.content.querySelector('title')?.textContent || 'Padel Check - Gestión de torneos para clubes'
    document.head.append(...template.content.querySelectorAll('[data-marketing-seo]'))
  }, [pathname, missing])
  return <Suspense fallback={<div role="status" className="p-6">Cargando…</div>}><Outlet /></Suspense>
}

const router = createBrowserRouter(createRoutesFromElements(
      <Route element={<RouteMetadata />} errorElement={<StartupRouteError />}>
        <Route path="/help" element={<StartupReady><HelpPage failure={window.location.hash === '#error'} /></StartupReady>} />
        <Route path="/club-dashboard-access/:clubId" element={<StartupReady><ClubDashboardAccessPage /></StartupReady>} />
        <Route path="/billing/return" element={<StartupReady><CheckoutReturnPage /></StartupReady>} />
        <Route path="/club/players/add" element={<ProtectedRoute><StartupReady><DirectClubPlayerPage /></StartupReady></ProtectedRoute>} />
        <Route path="/club/settings" element={<ProtectedRoute><StartupReady><MyClubPage /></StartupReady></ProtectedRoute>} />
        <Route path="/club/events" element={<ProtectedRoute><StartupReady><ClubEventsPage /></StartupReady></ProtectedRoute>} />
        <Route path="/club/events/:eventId/*" element={<ProtectedRoute><StartupReady><ClubEventsPage /></StartupReady></ProtectedRoute>} />
        <Route path="/club/plan" element={<ProtectedRoute><StartupReady><ClubPlanPage /></StartupReady></ProtectedRoute>} />
        <Route path="/club/settings/info" element={<ProtectedRoute><StartupReady><ClubInfoPage /></StartupReady></ProtectedRoute>} />
        <Route path="/club/settings/info/preview" element={<ProtectedRoute><StartupReady><ClubPublicProfilePage preview /></StartupReady></ProtectedRoute>} />
        <Route path="/club/settings/tournaments" element={<ProtectedRoute><StartupReady><ClubSportSettingsPage /></StartupReady></ProtectedRoute>} />
        <Route path="/club/settings/ranking" element={<ProtectedRoute><StartupReady><RankingSettingsPage /></StartupReady></ProtectedRoute>} />
        <Route path="/club/settings/venues/*" element={<ProtectedRoute><StartupReady><ClubVenuesPage /></StartupReady></ProtectedRoute>} />
        <Route path="/club/settings/categories" element={<ProtectedRoute><StartupReady><CategoryPolicyPage /></StartupReady></ProtectedRoute>} />
        <Route path="/club/players/:playerId" element={<ProtectedRoute><StartupReady><ClubPlayerProfilePage /></StartupReady></ProtectedRoute>} />
        <Route path={ROUTES.publicTournaments} element={<StartupReady><PublicEventsPage /></StartupReady>} />
        <Route path="/tournaments/:eventId/divisions/:divisionId" element={<StartupReady><PublicTournamentPage /></StartupReady>} />
        <Route path="/tournaments/:eventId" element={<StartupReady><PublicTournamentPage /></StartupReady>} />
        <Route path="/clubs/:clubId/public" element={<StartupReady><ClubPublicProfilePage /></StartupReady>} />
        <Route path="/clubs/:clubId/ranking" element={<StartupReady><RankingPage /></StartupReady>} />
        <Route path="/club/players" element={<ProtectedRoute><StartupReady><ClubPlayersPage /></StartupReady></ProtectedRoute>} />
        <Route
          path={ROUTES.login}
          element={
            <RedirectIfAuthenticated>
              <LoginPage />
            </RedirectIfAuthenticated>
          }
        />
        <Route path="/forgot-password" element={<StartupReady><RecoveryPage /></StartupReady>} />
        <Route path="/reset-password" element={<StartupReady><RecoveryPage reset /></StartupReady>} />
        <Route path="/activate-player" element={<StartupReady><RecoveryPage reset purpose="invitation" /></StartupReady>} />
        <Route path="/request-player-invitation" element={<StartupReady><RecoveryPage purpose="invitation" /></StartupReady>} />
        <Route path="/auth/google/verify-email" element={<StartupReady><GoogleVerifyEmailPage /></StartupReady>} />
        <Route path={ROUTES.authContinue} element={<ContinueRoute />} />
        <Route path={ROUTES.registerPlayer} element={<RedirectIfAuthenticated><PlayerRegisterPage /></RedirectIfAuthenticated>} />
        <Route path={`${ROUTES.registerPlayer}/verify`} element={<StartupReady><PlayerRegisterPage /></StartupReady>} />
        <Route path={ROUTES.registerClub} element={<ClubRegisterGate />} />
        <Route path={`${ROUTES.registerClub}/verify`} element={<StartupReady><ClubRegisterPage /></StartupReady>} />
        <Route path={`/verify`} element={<StartupReady><ClubRegisterPage /></StartupReady>} />
        <Route path={ROUTES.pricing} element={<StartupReady><PricingPage /></StartupReady>} />
        <Route element={<PublicLayout />}>
          <Route path={ROUTES.home} element={<StartupReady><LandingPage /></StartupReady>} />
          <Route path={ROUTES.designSystem} element={<StartupReady><DesignSystemPage /></StartupReady>} />
          <Route path={ROUTES.faq} element={<StartupReady><FaqPage /></StartupReady>} />
          <Route path={ROUTES.register} element={<Navigate to={ROUTES.registerClub} replace />} />

        </Route>

        <Route
          path={ROUTES.app}
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StartupReady><DashboardPage /></StartupReady>} />
          <Route path="events" element={<StartupReady><EventsListPage /></StartupReady>} />
          <Route path="events/location" element={<StartupReady><EventsLocationPage /></StartupReady>} />
          <Route path="events/:eventId" element={<StartupReady><EventDetailPage /></StartupReady>} />
          <Route path="events/:eventId/categories/:categoryId/enroll" element={<StartupReady><EventCategoryEnrollPage /></StartupReady>} />
          <Route path="events/:eventId/categories/:categoryId" element={<EventCategoryLayout />}>
            <Route index element={<EventCategoryDefaultRedirect />} />
            <Route path=":tab" element={<EventCategoryTabPage />} />
          </Route>
          <Route path="events/:eventId/registrations" element={<LegacyEventTabRedirect tab="inscripciones" />} />
          <Route path="events/:eventId/qualifier" element={<LegacyEventTabRedirect tab="clasificatoria" />} />
          <Route path="events/:eventId/brackets" element={<LegacyEventTabRedirect tab="cuadros" />} />
          <Route path="events/:eventId/enroll" element={<LegacyEventEnrollRedirect />} />
          <Route path="tournaments" element={<StartupReady><DashboardPage /></StartupReady>} />
          <Route path="categories" element={<StartupReady><DashboardPage /></StartupReady>} />
          <Route path="players" element={<StartupReady><PlayersPage /></StartupReady>} />
          <Route path="pairs" element={<StartupReady><DashboardPage /></StartupReady>} />
          <Route path="courts" element={<StartupReady><DashboardPage /></StartupReady>} />
          <Route path="matches" element={<StartupReady><DashboardPage /></StartupReady>} />
          <Route path="settings" element={<StartupReady><PlayerProfilePage /></StartupReady>} />
          <Route path="settings/edit" element={<StartupReady><EditProfilePage /></StartupReady>} />
          <Route path="settings/security" element={<StartupReady><SecurityPage /></StartupReady>} />
          <Route path="settings/security/password" element={<StartupReady><SecurityPage changing /></StartupReady>} />
          <Route path="players/:playerId" element={<StartupReady><PlayerProfilePage /></StartupReady>} />
          <Route path="players/:playerId/history" element={<StartupReady><PlayerHistoryPage /></StartupReady>} />
          <Route path="players/:playerId/history/:eventId/:divisionId/results" element={<StartupReady><TournamentResultsPage /></StartupReady>} />
          <Route path="my-tournaments" element={<StartupReady><MyTournamentsPage /></StartupReady>} />
        </Route>

        <Route path="/privacidad" element={<StartupReady><PilotLegalPage document="privacy" /></StartupReady>} />
        <Route path="/privacidad/v3" element={<StartupReady><PilotLegalPage document="privacy" /></StartupReady>} />
        <Route path="/privacidad/v2" element={<StartupReady><PilotLegalPage document="privacy" version={2} /></StartupReady>} />
        <Route path="/privacidad/v1" element={<StartupReady><PilotLegalPage document="privacy" version={1} /></StartupReady>} />
        <Route path="/condiciones-del-servicio" element={<StartupReady><PilotLegalPage document="terms" /></StartupReady>} />
        <Route path="/condiciones-del-servicio/v3" element={<StartupReady><PilotLegalPage document="terms" /></StartupReady>} />
        <Route path="/condiciones-del-servicio/v2" element={<StartupReady><PilotLegalPage document="terms" version={2} /></StartupReady>} />
        <Route path="/condiciones-del-servicio/v1" element={<StartupReady><PilotLegalPage document="terms" version={1} /></StartupReady>} />
        <Route path="/autorizacion-publicacion" element={<StartupReady><PlayerPublicationPage /></StartupReady>} />
        <Route path="/owner/player-publication" element={<OwnerGate><OwnerPlayerPublicationPage /></OwnerGate>} />
        <Route path="/owner" element={<OwnerGate><OwnerBillingPage /></OwnerGate>} />
        <Route path="/owner/catalog" element={<OwnerGate><OwnerCatalogPage /></OwnerGate>} />
        <Route path="/owner/notices" element={<OwnerGate><OwnerNoticesPage /></OwnerGate>} />
        <Route path="/owner/payments" element={<OwnerGate><OwnerPaymentSettingsPage /></OwnerGate>} />
        <Route id="not-found" path="*" element={<StartupReady><NotFoundPage /></StartupReady>} />
      </Route>
))

export function AppRouter() {
  return <><RouterProvider router={router} /><ReportNotice /></>
}
