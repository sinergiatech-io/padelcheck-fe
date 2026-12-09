import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import court from '@/assets/event-detail/court.svg?url'
import { accessError, eventDetailDisplay, isEventUnavailable, useDiscoveredEvent } from '../api/events.api'
import { ShareTournament } from '@/features/public-tournaments/ShareTournament'
import { EventCard } from '../components/EventCard'
import { EventCategoryCard } from '../components/EventCategoryCard'
import { EventDetailNotice, EventDetailSkeleton } from '../components/EventDetailStates'

export function EventDetailPage() {
  const { eventId } = useParams()
  const query = useDiscoveredEvent(eventId)
  const event = query.data
  const unavailable = isEventUnavailable(query.error)
  const permission = accessError(query.error)

  return (
    <div className="mx-auto flex w-full max-w-[402px] flex-col gap-4 md:max-w-3xl">
      {!event && (query.isPending || query.isFetching) && <EventDetailSkeleton />}
      {query.isError && (event || !query.isFetching) && (
        <>
          <EventDetailNotice unavailable={unavailable} permission={permission} />
          {unavailable || permission ? (
            <Button asChild className="h-12 w-full rounded-[8px]">
              <Link to="/app/events">Volver a eventos</Link>
            </Button>
          ) : (
            <Button className="h-12 w-full rounded-[8px]" loading={query.isFetching}
              onClick={() => void query.refetch({ cancelRefetch: false })}>
              Reintentar
            </Button>
          )}
        </>
      )}
      {event && (
        <>
          <EventCard event={eventDetailDisplay(event)} detail />
            {event.status !== 'DRAFT' && event.status !== 'CANCELLED' && <ShareTournament id={event.id} title={event.title} />}
          <section className="mt-2 grid gap-4" aria-labelledby="event-categories">
            <div className="flex items-start justify-between gap-4">
              <h2 id="event-categories" className="text-xl font-bold leading-7 text-black">Categorías</h2>
              <p className="text-sm font-medium leading-5 text-[#605e64]">
                {event.categoryCount} {event.categoryCount === 1 ? 'categoría' : 'categorías'}
              </p>
            </div>
            {event.categories.map(category => <EventCategoryCard key={category.id} event={event} category={category} />)}
            {event.categoryCount === 0 && (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#dfdfdf] bg-surface p-4 text-center">
                <span className="flex h-6 w-6 items-center justify-center"><img src={court} alt="" /></span>
                <div>
                  <p className="text-sm font-medium leading-5 text-[#605e64]">Todavía no hay categorías para este evento</p>
                  <p className="text-caption text-[#929195]">Las categorías aparecerán acá.</p>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
