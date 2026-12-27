import { useLayoutEffect, useRef } from 'react'
import { createBrowserRouter, createRoutesFromElements, Navigate, Outlet, Route, RouterProvider, useLocation, useMatches, useSearchParams } from 'react-router-dom'
import { pageHead } from '@/lib/marketing-seo'
import { NotFoundPage, notFoundTitle } from './NotFoundPage'
import { CategoryPolicyPage } from '@/features/club/category-policy/CategoryPolicyPage'
import { ClubPlayerProfilePage } from '@/features/club/player-profile/ClubPlayerProfilePage'
import { ClubPlayersPage } from '@/features/club/linked-players/ClubPlayersPage'
import { ClubVenuesPage, MyClubPage } from '@/features/club/venues/ClubVenuesPage'
import { ClubPlanPage } from '@/features/club/plan/ClubPlanPage'
import { CheckoutReturnPage } from '@/features/club/plan/CheckoutReturnPage'
import { ClubInfoPage } from '@/features/club/profile/ClubInfoPage'
import { DirectClubPlayerPage } from '@/features/club/direct-players/DirectClubPlayerPage'
import { ClubSportSettingsPage } from '@/features/club/profile/ClubSportSettingsPage'
import { ClubPublicProfilePage } from '@/features/club/profile/ClubPublicProfilePage'
import { RankingPage } from '@/features/ranking/RankingPage'
import { RankingSettingsPage } from '@/features/ranking/RankingSettingsPage'
import { useAuth } from '@/context/AuthContext'
import { ROUTES } from '@/lib/constants'
import { PublicEventsPage, PublicTournamentPage } from '@/features/public-tournaments/PublicTournamentsPage'
import PublicLayout from '@/features/public/shared/layouts/PublicLayout'
import AppLayout from '@/features/app/layout/AppLayout'
import { LandingPage } from '@/features/public/landing/pages/LandingPage'
import { PricingPage } from '@/features/public/pricing/pages/PricingPage'
import { FaqPage } from '@/features/public/faq/pages/FaqPage'
import { acceptedReturnPath } from '@/features/auth/access-destination'
import { GoogleVerifyEmailPage } from '@/features/auth/components/GoogleJourney'
import { readGoogleClubDraft } from '@/features/club-onboarding/google-club-draft'
import { ContinuePage } from '@/features/auth/pages/ContinuePage'
import { RecoveryPage } from '@/features/auth/pages/RecoveryPage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { ClubRegisterPage } from '@/features/club-onboarding/ClubRegisterPage'
import { PlayerRegisterPage } from '@/features/auth/pages/PlayerRegisterPage'
import { SessionUnverifiedPage } from '@/features/auth/pages/SessionUnverifiedPage'
import { MyTournamentsPage } from '@/features/app/my-tournaments/pages/MyTournamentsPage'
import { PlayersPage } from '@/features/app/players/PlayersPage'
import { PlayerHistoryPage, PlayerProfilePage, TournamentResultsPage } from '@/features/app/player-profile/ProfilePage'
import { EditProfilePage, SecurityPage } from '@/features/app/player-profile/ProfileForms'
import { DashboardPage } from '@/features/app/dashboard/pages/DashboardPage'
import { ClubDashboardAccessPage } from '@/features/app/dashboard/pages/ClubDashboardAccessPage'
import { DesignSystemPage } from '@/features/design-system/pages/DesignSystemPage'
import { ClubEventsPage } from '@/features/club/events/ClubEventsPage'
import { EventsListPage } from '@/features/app/events/pages/EventsListPage'
import { EventsLocationPage } from '@/features/app/events/pages/EventsLocationPage'
import { EventDetailPage } from '@/features/app/events/pages/EventDetailPage'
import { EventCategoryLayout } from '@/features/app/events/pages/EventCategoryLayout'
import {
  EventCategoryDefaultRedirect,
  EventCategoryTabPage,
  LegacyEventEnrollRedirect,
  LegacyEventTabRedirect,
} from '@/features/app/events/pages/EventCategoryTabPage'
import { EventCategoryEnrollPage } from '@/features/app/events/pages/EventCategoryEnrollPage'
import { PlayerPublicationPage } from '@/features/auth/PlayerPublicationPage'
import { OwnerPlayerPublicationPage } from '@/features/owner/OwnerPlayerPublicationPage'
import { PilotLegalPage } from '@/features/public/PilotLegalPage'
import { OwnerBillingPage } from '@/features/owner/OwnerBillingPage'
import { OwnerCatalogPage } from '@/features/owner/OwnerCatalogPage'
import { OwnerGate } from '@/features/owner/OwnerGate'
import { OwnerNoticesPage } from '@/features/owner/OwnerNoticesPage'
import { OwnerPaymentSettingsPage } from '@/features/owner/OwnerPaymentSettingsPage'
import { ProtectedRoute } from './ProtectedRoute'
import { ReportNotice } from '@/features/help/ReportNotice'
import { HelpPage } from '@/features/help/HelpPage'
import { StartupReady, StartupRouteError } from '@/features/startup/StartupReady'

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
  return <Outlet />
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
