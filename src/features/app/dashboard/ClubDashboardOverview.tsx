import { AlertCircle, ArrowRight, CalendarDays, ChevronRight, Trophy, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { eventDates, statusLabels, type ClubEvent } from '@/features/club/events/event-model'
import { dashboardDate, dashboardMatchStage, dashboardMatchTime, divisionPath, eventPath, summarizeEvents } from './club-dashboard-overview'
import type { DashboardDetails } from './dashboard-schema'

const panel = 'rounded-[14px] border border-[#dfdde3] bg-[#fefefe]'
const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-700'
const actions = {
  DRAFT: 'Seguir editando', PUBLISHED: 'Ver torneo', INSCRIPTION_OPEN: 'Gestionar inscripciones',
  INSCRIPTION_CLOSED: 'Ir a generar el torneo', IN_PROGRESS: 'Ir al torneo', FINISHED: 'Ver torneo', CANCELLED: 'Ver torneo',
}

export function ClubDashboardOverview({ events, canOperate, details, loading, failed, forbidden, retry }: {
  events: readonly ClubEvent[]
  canOperate: boolean
  details?: DashboardDetails
  loading: boolean
  failed: boolean
  forbidden: boolean
  retry: () => void
}) {
  const { day } = dashboardDate(new Date())
  const summary = summarizeEvents(events, details?.today ?? day)
  const active = summary.activeNow
  const pending = canOperate ? details?.pending : null
  const capacity = details?.capacity
  const featured = summary.featured
  const featuredPath = featured ? eventPath(featured) + (canOperate && featured.status === 'DRAFT' ? '/edit' : '') : ''
  const upcoming = summary.upcoming.filter(event => event.id !== featured?.id).slice(0, 2)

  return <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
    {pending ? <section aria-labelledby="club-priority">
      <h2 id="club-priority" className="mb-2.5 text-[17px] font-bold leading-6">Requiere atención</h2>
      <div className={panel + ' space-y-2.5 p-3.5'}>
        <p className="flex items-center gap-2.5 text-xs font-semibold text-[#605e64]">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#fff0d7] text-[#8c5009]"><AlertCircle size={17} aria-hidden="true" /></span>
          <span className="min-w-0 break-words">{pending.category.eventName} · {pending.category.divisionName}</span>
        </p>
        <div>
          <p className="text-[22px] font-bold leading-tight tracking-tight">{pending.unscheduledCount === 1 ? '1 partido sin programar' : pending.unscheduledCount + ' partidos sin programar'}</p>
          <p className="mt-1 text-[13px] leading-5 text-[#605e64]">Asigná fecha, hora y cancha desde la categoría.</p>
        </div>
        <Button asChild className="relative h-11 w-full rounded-lg font-bold"><Link to={divisionPath({ id: pending.category.eventId }, { id: pending.category.divisionId }) + '/matches/unscheduled'}>
          Programar partidos <ArrowRight className="absolute right-3" aria-hidden="true" />
        </Link></Button>
      </div>
    </section> : featured ? <section aria-labelledby="club-priority">
      <h2 id="club-priority" className="mb-2.5 text-[17px] font-bold leading-6">{
        featured.status === 'IN_PROGRESS' ? 'Torneo en curso'
          : featured.status === 'DRAFT' ? 'Retomá tu torneo'
          : featured.status === 'INSCRIPTION_CLOSED' && canOperate ? 'Requiere atención'
          : 'Próximo torneo'
      }</h2>
      <div className={panel + ' space-y-2.5 p-3.5'}>
        <p className="text-xs font-semibold text-[#605e64]">{statusLabels[featured.status]}</p>
        <div>
          <p className="break-words text-[22px] font-bold leading-tight tracking-tight">{featured.name}</p>
          <p className="mt-1 text-[13px] leading-5 text-[#605e64]">{eventDates(featured.startDate, featured.endDate)}</p>
        </div>
        <Button asChild className="relative h-11 w-full rounded-lg font-bold"><Link to={featuredPath}>
          {canOperate ? actions[featured.status] : 'Ver torneo'} <ArrowRight className="absolute right-3" aria-hidden="true" />
        </Link></Button>
      </div>
    </section> : <section aria-labelledby="club-priority">
      <h2 id="club-priority" className="mb-2.5 text-[17px] font-bold leading-6">No hay torneos activos</h2>
      <div className={panel + ' space-y-2.5 p-3.5'}>
        <p className="text-sm text-[#605e64]">Podés consultar los torneos anteriores desde Eventos.</p>
        <Button asChild className="relative h-11 w-full rounded-lg font-bold"><Link to={canOperate ? '/club/events/new' : '/club/events'}>
          {canOperate ? 'Crear torneo' : 'Ver eventos'} <ArrowRight className="absolute right-3" aria-hidden="true" />
        </Link></Button>
      </div>
    </section>}

    <section aria-labelledby="club-summary" className="lg:col-start-1">
      <h2 id="club-summary" className="mb-2.5 text-[17px] font-bold leading-6">Resumen del club</h2>
      <div className="grid grid-cols-2 gap-2.5">
        <div className={panel + ' min-w-0 px-3.5 py-3'}>
          <p className="flex items-start justify-between gap-1 text-[28px] font-bold leading-9">{summary.active.length}<Trophy size={19} className="shrink-0 text-[#605e64]" aria-hidden="true" /></p>
          <p className="mt-1 text-[13px] font-bold leading-4">{summary.active.length === 1 ? 'Torneo en curso' : 'Torneos en curso'}</p>
          {summary.active.length === 1 && active && <p className="mt-1.5 break-words text-xs text-[#605e64]">{active.name}</p>}
        </div>
        <div className={panel + ' min-w-0 px-3.5 py-3'}>
          {capacity ? <>
            <p className="flex items-start justify-between gap-1">
              <span className="text-[28px] font-bold leading-9">{capacity.confirmedCount} <span className="text-[13px] font-semibold text-[#605e64]">de {capacity.maxPairs}</span></span>
              <Users size={19} className="shrink-0 text-[#605e64]" aria-hidden="true" />
            </p>
            <p className="mt-1 text-[13px] font-bold leading-4">Parejas confirmadas</p>
            <p className="mt-1.5 break-words text-xs text-[#605e64]">{capacity.category.eventName} · {capacity.category.divisionName}</p>
            <span aria-hidden="true" className="mt-2 block h-1 overflow-hidden rounded-full bg-[#e7e7e8]">
              <span className="block h-full rounded-full bg-[#a4ad22]" style={{ width: Math.min(100, capacity.confirmedCount / capacity.maxPairs * 100) + '%' }} />
            </span>
          </> : <>
            <p className="flex items-start justify-between gap-1 text-[28px] font-bold leading-9">{summary.upcoming.length}<Users size={19} className="shrink-0 text-[#605e64]" aria-hidden="true" /></p>
            <p className="mt-1 text-[13px] font-bold leading-4">{summary.upcoming.length === 1 ? 'Próximo torneo' : 'Próximos torneos'}</p>
          </>}
        </div>
      </div>
    </section>

    <section aria-labelledby="club-agenda" className="lg:col-start-2 lg:row-start-1 lg:row-span-2">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 id="club-agenda" className="text-[17px] font-bold leading-6">Agenda de hoy</h2>
        <CalendarDays size={18} className="shrink-0 text-[#605e64]" aria-hidden="true" />
      </div>
      <div className={panel}>
        {loading ? <p className="p-3.5 text-sm text-[#605e64]" role="status">Cargando la agenda…</p>
          : forbidden ? <p className="p-3.5 text-sm text-[#605e64]" role="status">No tenés acceso a la agenda del club.</p>
            : failed ? <div className="space-y-2 p-3.5 text-sm text-[#605e64]" role="status">
              <p>No pudimos cargar la agenda y los pendientes.</p>
              <Button variant="secondary" size="sm" onClick={retry}>Reintentar</Button>
            </div>
              : details?.agenda.length ? <ul className="divide-y divide-[#e7e7e8]">
                {details.agenda.map(match => <li key={match.matchId}>
                  <Link className={focus + ' flex min-h-16 items-center gap-3 rounded-lg px-3.5 py-3'} state={{ fromClubAgenda: true }}
                    to={divisionPath({ id: match.category.eventId }, { id: match.category.divisionId }) + '/matches?partido=' + encodeURIComponent(match.matchId)}>
                    <time dateTime={match.scheduledAt} className="w-[46px] shrink-0 text-sm font-bold tabular-nums">{dashboardMatchTime(match.scheduledAt)}</time>
                    <span className="min-w-0 flex-1 break-words border-l border-divider pl-3">
                      <span className="block text-[13px] font-bold">{dashboardMatchStage(match)} · {match.category.divisionName}</span>
                      <span className="mt-1 block text-xs text-[#605e64]">{match.category.eventName} · {match.courtName}</span>
                      <span className="block text-xs text-[#605e64]">{match.venueName}</span>
                    </span>
                    <ChevronRight size={17} className="shrink-0 text-[#605e64]" aria-hidden="true" />
                  </Link>
                </li>)}
              </ul> : <p className="p-3.5 text-sm text-[#605e64]">No quedan partidos programados para hoy.</p>}
      </div>
    </section>

    {upcoming.length > 0 && <section aria-labelledby="club-upcoming" className="lg:col-span-2">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h2 id="club-upcoming" className="text-[17px] font-bold leading-6">Más torneos</h2>
        <Link className={focus + ' rounded-sm text-xs font-semibold text-[#605e64] underline-offset-4 hover:underline'} to="/club/events">Ver eventos</Link>
      </div>
      {upcoming.length > 0 && <ul className={panel + ' divide-y divide-[#e7e7e8]'}>
        {upcoming.map(event => <li key={event.id}>
          <Link className={focus + ' flex items-center justify-between gap-3 rounded-lg p-3.5'} to={eventPath(event)}>
            <span className="min-w-0 break-words"><span className="block text-sm font-semibold">{event.name}</span>
              <span className="mt-0.5 block text-xs text-[#605e64]">{statusLabels[event.status]} · {eventDates(event.startDate, event.endDate)}</span></span>
            <ChevronRight size={17} className="shrink-0 text-[#605e64]" aria-hidden="true" />
          </Link>
        </li>)}
      </ul>}
    </section>}
  </div>
}
