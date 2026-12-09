import { Link, Outlet, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { hasPendingQualifierLabels } from '@/features/club/events/match-fixture'
import { StartupReady } from '@/features/startup/StartupReady'
import { hasPublishedMatches, useCategoryMatches } from '../api/category-matches.api'
import { useCategoryQualifier } from '../api/category-qualifier.api'
import { accessError, canOpenEventEnrollment, isEventUnavailable, useDiscoveredEvent } from '../api/events.api'
import { registrationAccessDenied, useDivisionEntries } from '../api/registration.api'
import { findEventCategory } from '../category-routes'
import { CategoryEnrollFab } from '../components/CategoryEnrollFab'
import { CategoryBracketsTab } from '../components/CategoryBracketsTab'
import { CategoryMatchesTab } from '../components/CategoryMatchesTab'
import { CategoryQualifierTab } from '../components/CategoryQualifierTab'
import { CategoryRegistrationPanel } from '../components/CategoryRegistrationPanel'
import { CategorySelector } from '../components/CategorySelector'
import { CategoryTabs } from '../components/CategoryTabs'
import { EnrollmentModal } from '../components/EnrollmentModal'
import { EnrollmentModalAutoOpen } from '../components/EnrollmentModalAutoOpen'
import { EventDetailNotice, EventDetailSkeleton } from '../components/EventDetailStates'
import { categoryEnrollFabScrollPadding } from '../components/category-enroll-fab.constants'
import { EnrollmentModalProvider } from '../context/EnrollmentModalContext'
import { divisionState } from '../registration-state'

export function EventCategoryLayout() {
  const { eventId = '', categoryId = '', tab = '' } = useParams()
  const query = useDiscoveredEvent(eventId)
  const event = query.data
  const category = findEventCategory(event, categoryId)
  const registrationsTab = tab === 'inscripciones'
  const matchesTab = tab === 'partidos'
  const qualifierTab = tab === 'clasificatoria'
  const bracketsTab = tab === 'cuadros'
  const publishedMatches = !!event && hasPublishedMatches(event.status)
  const matches = useCategoryMatches(eventId, categoryId, matchesTab && !!category && publishedMatches)
  const entries = useDivisionEntries(eventId, categoryId, registrationsTab && Boolean(category))
  const permission = accessError(query.error)
  const unavailable = isEventUnavailable(query.error)
  const publishedResults = publishedMatches && !permission && !unavailable
  const bracket = useCategoryMatches(eventId, categoryId, bracketsTab && !!category && publishedResults, 'ELIMINATION')
  const qualifier = useCategoryQualifier(eventId, categoryId, !!category && publishedResults
    && (qualifierTab || (bracketsTab && hasPendingQualifierLabels(bracket.data))))

  if (!event && (query.isPending || query.isFetching)) return <StartupReady><EventDetailSkeleton /></StartupReady>
  if (!event) return (
    <StartupReady>
      <div className="mx-auto grid w-full max-w-[402px] gap-4 md:max-w-3xl">
        <EventDetailNotice unavailable={unavailable} permission={permission} />
        {unavailable || permission ? (
          <Button asChild className="h-12"><Link to="/app/events">Volver a eventos</Link></Button>
        ) : <Button className="h-12" onClick={() => void query.refetch({ cancelRefetch: false })}>Reintentar</Button>}
      </div>
    </StartupReady>
  )
  if (!category) return (
    <StartupReady>
      <p className="text-body-sm text-dark-700">Categoría no encontrada.</p>
      <Link to={`/app/events/${event.id}`} className="inline-flex min-h-11 items-center underline">Volver al evento</Link>
    </StartupReady>
  )

  const state = divisionState(event, category, entries.data)
  const canEnroll = registrationsTab && !registrationAccessDenied(entries.error) && state.kind !== 'full'
    && !entries.data?.some(entry => entry.isOwn) && canOpenEventEnrollment(event, category)
  const retry = () => void Promise.all([query.refetch({ cancelRefetch: false }), entries.refetch({ cancelRefetch: false })])
  return (
    <EnrollmentModalProvider key={category.id}>
      <div className="mx-auto flex w-full flex-col bg-[#f7f7f7] max-md:-mx-4 max-md:-mt-4 max-md:w-[calc(100%+2rem)] md:max-w-3xl">
        <div className="shrink-0 bg-surface">
          <CategorySelector event={event} category={category} activeTab={tab} />
          <CategoryTabs />
        </div>
        <div className={`min-h-0 flex-1 px-4 ${bracketsTab ? 'pt-2' : matchesTab ? 'pt-3' : 'pt-6'}`} style={{ paddingBottom: canEnroll ? categoryEnrollFabScrollPadding() : 24 }}>
          {registrationsTab ? (
            <StartupReady>
              <CategoryRegistrationPanel event={event} category={category} entries={entries} detailError={query.error} onRetry={retry} />
            </StartupReady>
          ) : matchesTab ? (
            <StartupReady>
              <CategoryMatchesTab
                query={matches}
                published={publishedMatches}
                detailError={query.error}
                onRetry={() => {
                  if (publishedMatches) void matches.refetch({ cancelRefetch: false })
                  else void query.refetch({ cancelRefetch: false })
                }}
              />
            </StartupReady>
          ) : qualifierTab ? (
            <StartupReady>
              <CategoryQualifierTab
                query={qualifier}
                published={publishedResults}
                detailError={query.error}
                onRetry={() => {
                  if (query.error || !publishedResults) void query.refetch({ cancelRefetch: false })
                  if (publishedResults) void qualifier.refetch({ cancelRefetch: false })
                }}
              />
            </StartupReady>
          ) : bracketsTab ? (
            <StartupReady>
              <CategoryBracketsTab
                query={bracket}
                qualifierZones={qualifier.isSuccess ? qualifier.data : undefined}
                published={publishedResults}
                detailError={query.error}
                onRetry={() => {
                  if (query.error || !publishedResults) void query.refetch({ cancelRefetch: false })
                  if (publishedResults) void bracket.refetch({ cancelRefetch: false })
                }}
              />
            </StartupReady>
          ) : <Outlet context={category} />}
        </div>
        {canEnroll && <CategoryEnrollFab waitlist={state.kind === 'waitlist'} />}
        {registrationsTab && <EnrollmentModalAutoOpen allowed={canEnroll} />}
        {registrationsTab && <EnrollmentModal eventId={event.id} categoryId={category.id} waitlist={state.kind === 'waitlist'} />}
      </div>
    </EnrollmentModalProvider>
  )
}
