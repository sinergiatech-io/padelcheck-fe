import { StartupReady } from '@/features/startup/StartupReady'
import { Navigate, useOutletContext, useParams } from 'react-router-dom'
import { useDiscoveredEvent } from '../api/events.api'
import {
  CATEGORY_TAB_LABELS,
  eventCategoryOpenEnrollmentPath,
  eventCategoryTabPath,
  getDefaultCategoryTab,
  isCategoryTab,
} from '../category-routes'
import type { PlayerEventCategory } from '../types'

export function EventCategoryTabPage() {
  const { eventId = '', categoryId = '', tab = '' } = useParams()
  const category = useOutletContext<PlayerEventCategory>()
  if (!isCategoryTab(tab)) {
    return <Navigate to={eventCategoryTabPath(eventId, categoryId, 'inscripciones')} replace />
  }

  return (
    <StartupReady>
      <section className="rounded-2xl border border-divider bg-surface p-4">
        <h2 className="font-semibold">{CATEGORY_TAB_LABELS[tab]} · {category.name}</h2>
        <p className="mt-1 text-body-sm text-dark-700">{category.playerCount} {category.playerCount === 1 ? 'jugador confirmado' : 'jugadores confirmados'}</p>
        <p className="mt-2 text-body-sm text-dark-700">El detalle de esta sección todavía no está disponible.</p>
      </section>
    </StartupReady>
  )
}

export function LegacyEventTabRedirect({ tab }: { tab: 'inscripciones' | 'clasificatoria' | 'cuadros' }) {
  const { eventId = '' } = useParams()
  const query = useDiscoveredEvent(eventId)
  if (query.isPending) return <p role="status" className="text-body-sm text-dark-700">Cargando…</p>
  const category = query.data?.categories[0]
  return <Navigate to={category ? eventCategoryTabPath(eventId, category.id, tab) : `/app/events/${eventId}`} replace />
}

export function LegacyEventEnrollRedirect() {
  const { eventId = '' } = useParams()
  const query = useDiscoveredEvent(eventId)
  if (query.isPending) return <p role="status" className="text-body-sm text-dark-700">Cargando…</p>
  const category = query.data?.categories[0]
  return <Navigate to={category ? eventCategoryOpenEnrollmentPath(eventId, category.id) : `/app/events/${eventId}`} replace />
}

export function EventCategoryDefaultRedirect() {
  const { eventId = '', categoryId = '' } = useParams()
  const query = useDiscoveredEvent(eventId)
  if (query.isPending) return <p role="status" className="text-body-sm text-dark-700">Cargando…</p>
  const event = query.data
  return <Navigate to={event ? eventCategoryTabPath(event.id, categoryId, getDefaultCategoryTab(event.status)) : `/app/events/${eventId}`} replace />
}
