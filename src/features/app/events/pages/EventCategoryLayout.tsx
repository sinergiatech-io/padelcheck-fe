import { Link, Outlet, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { StartupReady } from '@/features/startup/StartupReady'
import { accessError, canOpenEventEnrollment, isEventUnavailable, useDiscoveredEvent } from '../api/events.api'
import { findEventCategory } from '../category-routes'
import { CategoryEnrollFab } from '../components/CategoryEnrollFab'
import { CategorySelector } from '../components/CategorySelector'
import { CategoryTabs } from '../components/CategoryTabs'
import { EnrollmentAvailabilityModal } from '../components/EnrollmentAvailabilityModal'
import { EnrollmentModalAutoOpen } from '../components/EnrollmentModalAutoOpen'
import { EventDetailNotice, EventDetailSkeleton } from '../components/EventDetailStates'
import { categoryEnrollFabScrollPadding } from '../components/category-enroll-fab.constants'
import { EnrollmentModalProvider } from '../context/EnrollmentModalContext'

export function EventCategoryLayout() {
  const { eventId = '', categoryId = '', tab = '' } = useParams()
  const query = useDiscoveredEvent(eventId)
  const event = query.data
  const category = findEventCategory(event, categoryId)
  const permission = accessError(query.error)
  const unavailable = isEventUnavailable(query.error)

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

  const canEnroll = tab === 'inscripciones' && canOpenEventEnrollment(event, category)
  return (
    <EnrollmentModalProvider key={category.id}>
      <div className="mx-auto flex w-full max-w-[402px] flex-col bg-[#f7f7f7] md:max-w-3xl">
        <div className="shrink-0 bg-surface">
          <CategorySelector event={event} category={category} activeTab={tab} />
          <CategoryTabs />
        </div>
        <div className="min-h-0 flex-1 px-4 pt-4" style={{ paddingBottom: canEnroll ? categoryEnrollFabScrollPadding() : 24 }}>
          <Outlet context={category} />
        </div>
        {canEnroll && <CategoryEnrollFab eventId={event.id} categoryId={category.id} />}
        <EnrollmentModalAutoOpen allowed={canEnroll} />
        {canEnroll && <EnrollmentAvailabilityModal categoryName={category.name} />}
      </div>
    </EnrollmentModalProvider>
  )
}
