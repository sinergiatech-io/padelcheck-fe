import { useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/api-client'
import { accessError, eventDisplay, useDiscoveredEvent } from '../api/events.api'
import { EventCard } from '../components/EventCard'

export function EventDetailPage() {
  const { eventId } = useParams()
  const event = useDiscoveredEvent(eventId)
  const permission = accessError(event.error)
  const unavailable = event.error instanceof ApiError && [400, 404].includes(event.error.status)

  return (
    <div className="mx-auto grid w-full max-w-[402px] gap-4 md:max-w-3xl">
      {event.isLoading && <div role="status" aria-label="Cargando evento" className="h-[251px] rounded-2xl bg-[#ddd]" />}
      {event.data && !permission && !unavailable && <EventCard event={eventDisplay(event.data)} detail />}
      {event.isError && <div role="alert" className="rounded-2xl border border-divider bg-surface p-4 text-sm">
        {permission ?? (unavailable ? 'Este torneo no está disponible.' : 'No pudimos cargar los detalles del evento.')}
        {!permission && !unavailable && <Button variant="ghost" onClick={() => void event.refetch()}>Reintentar</Button>}
      </div>}
    </div>
  )
}
