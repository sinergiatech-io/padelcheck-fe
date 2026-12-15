import { Skeleton } from '@/components/ui/skeleton'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SearchFieldIcon } from '@/components/icons/SearchFieldIcon'
import { useAuth } from '@/context/AuthContext'
import { Notice } from '../venues/ClubVenuesPage'
import { EventDateField } from './EventDateField'
import editIcon from '@/assets/venues/edit.svg'
import listPin from '@/assets/club-events/list-pin.svg'
import listDate from '@/assets/club-events/list-date.svg'
import listArrow from '@/assets/club-events/list-arrow.svg'
import hubPin from '@/assets/club-events/hub-pin.svg'
import hubDate from '@/assets/club-events/hub-date.svg'
import hubPrice from '@/assets/club-events/hub-price.svg'
import hubMenu from '@/assets/club-events/hub-menu.svg'
import hubScheduleNotice from '@/assets/club-events/hub-schedule-notice.svg'
import hubCancelled from '@/assets/club-events/hub-cancelled.svg'
import menuPublish from '@/assets/club-events/menu-publish.svg'
import menuEdit from '@/assets/club-events/menu-edit.svg'
import menuCancel from '@/assets/club-events/menu-cancel.svg'
import modalClose from '@/assets/club-events/modal-close.svg'
import { hubNotice, statusBackground } from './hub-model'
import { clubEvents } from './event-api'
import { publicTournamentKey } from '@/features/public-tournaments/api'
import { EventCard as TournamentCard } from '@/features/app/events/components/EventCard'
import { canEditEvent, eventWrite, withUploadedFlyer, withoutFlyer } from './event-model'
import { EventFlyerCover } from '@/features/app/events/components/EventFlyerCover'
import { EventFlyerField } from './EventFlyerField'
import { useRegistrationActions, useRegistrationWindow } from './registration-window'
import { EventRegistrationControls, RegistrationWindowFields } from './EventRegistrationControls'
import {
  availableInfrastructure, customNotice, eventDates, eventPrice, isCancellable, presets, statusLabels, toggleChoice, toggleVenue,
  validEventDates, validInfrastructure, venueLocation, type ClubEvent, type ClubEventDetail, type EventDraft,
} from './event-model'
import { detailKey, listKey, useEventDetail, useEventList, useEventSearch, useEventWizard } from './use-club-events'
import { Retry, Shell, danger, field, primary, secondary } from './EventShell'
import { DivisionWizard } from './DivisionWizard'
import { PublishedEventSuccess } from './EventSuccess'
import { activeDivisions, initialPlan, resumePlan, type DivisionPlan } from './division-model'
import { DivisionScreen, DivisionsSection } from './DivisionsSection'
import { DivisionFixture } from './DivisionFixture'
import { TournamentGenerationDialog } from './TournamentGenerationDialog'
import { divisionsKey, useDivisions } from './use-divisions'
import { MobileEventActions } from './MobileEventActions'
import { actionsByStatus } from './event-hub-actions'
import { Banner, TournamentLimitBanner } from './division-ui'
import { useModalDialog } from '@/lib/modal-dialog'

const ROOT = '/club/events'

export function ClubEventsPage() {
  const { user, destination } = useAuth()
  const { eventId, '*': rest } = useParams()
  if (destination?.kind !== 'club') return <Navigate to="/app" replace />
  const clubId = destination.clubId
  const context = user?.accessContexts?.find(context => context.activity === 'CLUB' && context.clubId === clubId)
  if (!context?.permissions?.includes('MANAGE_TOURNAMENTS')) {
    return <Shell title="Eventos"><Notice error>No tenés permiso para gestionar los eventos de este club.</Notice></Shell>
  }
  const inactive = context.clubStatus === 'INACTIVE'
  if (eventId === 'new') return inactive ? <Navigate to={ROOT} replace /> : <NewEvent key={clubId} clubId={clubId} admin={context.role === 'CLUB_ADMIN'} />
  if (eventId) return <EventScreen key={clubId + ':' + eventId} clubId={clubId} eventId={eventId} rest={rest ?? ''} inactive={inactive} />
  return <EventList key={clubId} clubId={clubId} inactive={inactive} admin={context.role === 'CLUB_ADMIN'} />
}

// Check once on entry. A background refresh must never discard a partially filled form.
function NewEvent({ clubId, admin }: { clubId: string; admin: boolean }) {
  const navigate = useNavigate()
  const [allowed, setAllowed] = useState<boolean | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    void clubEvents.creationAllowed(clubId, signal).catch(() => true).then(value => {
      if (!signal.aborted) setAllowed(value !== false)
    })
    return () => controller.abort()
  }, [clubId])
  if (allowed) return <Wizard clubId={clubId} />
  return <Shell title="Crear evento" back={() => navigate(ROOT, { replace: true })}>
    {allowed === null ? <Banner tone="loading" title="Consultando cupo de torneos" /> : <TournamentLimitBanner admin={admin} />}
  </Shell>
}

function EventList({ clubId, inactive, admin }: { clubId: string; inactive: boolean; admin: boolean }) {
  const capacity = useQuery({
    queryKey: ['event-creation-allowed', clubId],
    queryFn: ({ signal }) => clubEvents.creationAllowed(clubId, signal),
    enabled: !inactive,
    retry: false,
    refetchOnMount: 'always',
  })
  const events = useEventList(clubId)
  const search = useEventSearch(events.data ?? [])
  const navigate = useNavigate()
  return <Shell title="Eventos" footer={!inactive && (capacity.isSuccess && capacity.data === false
    ? <TournamentLimitBanner admin={admin} />
    : <Button className={primary} onClick={() => navigate(ROOT + '/new')}>Crear evento</Button>)}>
    {inactive && <Notice>El club está inactivo. Podés consultar sus eventos.</Notice>}
    <label className="relative block">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2"><SearchFieldIcon size={24} color="#605E64" /></span>
      <Input className="h-10 rounded-2xl border-[#b6b5b7] bg-[#fefefe] pl-12 text-sm shadow-none"
        aria-label="Buscar eventos" placeholder="Buscar eventos" value={search.search} onChange={event => search.setSearch(event.target.value)} />
    </label>
    {events.isPending && <Skeleton className="flex flex-col gap-4" role="status" aria-label="Cargando eventos">{[1, 2].map(item =>
      <div key={item} className="h-[259px] rounded-2xl bg-[#dedede]" />,
    )}</Skeleton>}
    {events.isError && <Retry retry={() => void events.refetch()}>No pudimos cargar los eventos.</Retry>}
    {search.searching && events.data && <div role="status" className="flex items-center gap-4 rounded-lg border border-[#c2d8fc] bg-[#ebf3fe] p-3">
      <img src={listDate} alt="" /><div><strong className="text-sm">Buscando eventos</strong><p className="text-xs text-[#605e64]">Esperá un momento.</p></div>
    </div>}
    {events.data && !search.searching && search.events.length === 0 &&
      <section className="flex flex-col items-center gap-4 py-12 text-center">
        <h2 className="text-base font-semibold">{search.search.trim() ? 'Sin resultados' : 'Todavía no hay eventos'}</h2>
        {search.search.trim()
          ? <p className="text-sm text-[#605e64]">Probá otra búsqueda.</p>
          : !inactive && <p className="text-sm text-[#605e64]">Creá un evento para empezar.</p>}
        {search.search.trim() && <Button variant="secondary" onClick={() => search.setSearch('')}>Limpiar búsqueda</Button>}
      </section>}
    {search.events.map(event => <EventCard key={event.id} event={event} />)}
  </Shell>
}

function EventCard({ event }: { event: ClubEvent }) {
  const location = venueLocation(event.venues)
  return <article className="overflow-hidden rounded-2xl border border-[#e7e7e8] bg-[#fefefe]">
    <EventFlyerCover flyerUrl={event.flyerUrl} title={event.name} className="h-[110px]" flyerPositionY={event.flyerPositionY}
      gradientClassName="bg-gradient-to-br from-[#e5e8a0] to-[#eef0c1]" overlayClassName="flex items-start justify-end p-3">
      <span className={'rounded-lg px-2 py-1 text-xs leading-4 ' + (event.status === 'INSCRIPTION_OPEN' ? 'bg-[#c9cf38]' : 'bg-[#dedde0]')}>{statusLabels[event.status]}</span>
    </EventFlyerCover>
    <div className="flex flex-col gap-1 px-4 pb-2 pt-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex-1 text-base font-semibold">{event.name}</h2>
        {canEditEvent(event.status) && <Link to={ROOT + '/' + event.id + '/edit'} aria-label={'Editar ' + event.name}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fff5e7]"><img src={editIcon} alt="" /></Link>}
      </div>
      <p className="text-sm text-[#605e64]">{event.venues.map(venue => venue.name).join(' y ')}</p>
      {location && <p className="flex items-center gap-2 text-xs text-[#605e64]"><img src={listPin} alt="" />{location}</p>}
      <p className="flex items-center gap-2 text-xs text-[#605e64]"><img src={listDate} alt="" />{eventDates(event.startDate, event.endDate)}</p>
      <Link className="mt-2 flex min-h-8 items-center justify-between text-sm font-semibold text-[#6b7009]" to={ROOT + '/' + event.id}>Ver detalles<img src={listArrow} alt="" /></Link>
    </div>
  </article>
}

function EventScreen({ clubId, eventId, rest, inactive }: { clubId: string; eventId: string; rest: string; inactive: boolean }) {
  const query = useEventDetail(clubId, eventId)
  const [searchParams] = useSearchParams()
  const matchParam = searchParams.get('partido')
  const targetMatchId = matchParam && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(matchParam) ? matchParam : undefined
  const navigate = useNavigate()
  const [mobile, setMobile] = useState(() => !window.matchMedia('(min-width: 768px)').matches)
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)')
    const update = () => setMobile(!desktop.matches)
    desktop.addEventListener('change', update)
    update()
    return () => desktop.removeEventListener('change', update)
  }, [])
  const event = query.data
  if (!inactive && event && rest === 'edit' && canEditEvent(event.status)) return <Wizard clubId={clubId} event={event} />
  const fixtureRoute = /^divisions\/([\w-]+)\/matches(\/unscheduled)?$/.exec(rest)
  if (event && fixtureRoute) return <DivisionFixture key={rest + ':' + mobile + ':' + (targetMatchId ?? '')} clubId={clubId} event={event}
    divisionId={fixtureRoute[1]} initiallyUnscheduled={Boolean(fixtureRoute[2])}
    targetMatchId={fixtureRoute[2] ? undefined : targetMatchId} inactive={inactive} mobile={mobile} />
  const divisionRoute = /^divisions\/(new|[\w-]+)(\/edit)?$/.exec(rest)
  if (event && divisionRoute) {
    if (mobile && divisionRoute[1] !== 'new' && !divisionRoute[2]) {
      return <DivisionFixture key={rest + ':mobile'} clubId={clubId} event={event}
        divisionId={divisionRoute[1]} initiallyUnscheduled={false} inactive={inactive} mobile />
    }
    return <DivisionScreen key={rest} clubId={clubId} event={event} inactive={inactive} divisionId={divisionRoute[1] === 'new' ? null : divisionRoute[1]} />
  }
  const error = query.isError && <div className="flex flex-col gap-7">
    <Notice error><strong>No pudimos cargar el evento</strong><br />Volvé a intentar para ver su información.</Notice>
    <Button className={primary} onClick={() => void query.refetch()}>Reintentar</Button>
  </div>
  if (event) return <EventHub clubId={clubId} event={event} loadError={error} inactive={inactive} />
  return <Shell title="Gestión del evento" hub back={() => navigate(ROOT)}>
    {query.isPending && <><div className="md:hidden"><Banner tone="loading" title="Cargando evento">Estamos buscando los datos del evento.</Banner></div><Skeleton role="status" aria-label="Cargando evento" className="hidden h-40 rounded-2xl bg-[#dedede] md:block" /></>}
    {error}
  </Shell>
}

function HubSummary({ event, schedulesPending }: { event: ClubEventDetail; schedulesPending: boolean }) {
  const venue = [event.venues.map(item => item.name).join(' y '), venueLocation(event.venues)].filter(Boolean).join(' · ')
  const tournamentCard = <TournamentCard detail clubHub event={{
    id: event.id, status: event.status, title: event.name, club: '',
    locationName: venue, dateLabel: eventDates(event.startDate, event.endDate),
    priceLabel: event.entryFee == null ? undefined : eventPrice(event.entryFee), flyerUrl: event.flyerUrl, flyerPositionY: event.flyerPositionY,
  }} />
  if (event.status === 'INSCRIPTION_CLOSED' || event.status === 'IN_PROGRESS') {
    return <><div className="md:hidden">{tournamentCard}</div><article className="hidden overflow-hidden rounded-2xl border border-[#e7e7e8] bg-[#fefefe] md:block">
      <EventFlyerCover flyerUrl={event.flyerUrl} title={event.name} className="h-[100px] rounded-2xl" flyerPositionY={event.flyerPositionY}
        gradientClassName="bg-gradient-to-r from-[#e6e9a3] to-[#eef0c1]" overlayClassName="flex flex-wrap content-start justify-end gap-2 p-3">
        {schedulesPending && <span className="rounded-lg border border-[#ffdca8] bg-[#fff5e7] px-2 py-0.5 text-xs text-[#755400]">Horarios a definir</span>}
        <span className="rounded-lg bg-[#c9cf38] px-2.5 py-1 text-xs leading-4">{statusLabels[event.status]}</span>
      </EventFlyerCover>
      <div className="flex flex-col gap-1 px-[15px] pb-[18px] pt-3">
        <h2 className="break-words text-base font-semibold">{event.name}</h2>
        <p className="text-sm font-medium text-[#605e64]">{[venue, eventDates(event.startDate, event.endDate)].filter(Boolean).join(' · ')}</p>
        <p className="text-xs text-[#855f00]">{event.status === 'INSCRIPTION_CLOSED' ? 'Listo para generar zonas y cuadro.'
          : schedulesPending ? 'Torneo generado sin horarios.'
            : event.schedulingMode === 'AUTO' ? 'Torneo generado. Los partidos ya tienen horario.' : 'Torneo generado.'}</p>
      </div>
    </article></>
  }
  const summary = <article className="rounded-2xl border border-[#e7e7e8] bg-[#fefefe] p-[15px]">
    <div className="mb-2 flex items-start justify-between gap-2">
      <h2 className="min-w-0 break-words text-base font-semibold">{event.name}</h2>
      <span className="shrink-0 rounded-lg px-2 py-1 text-xs leading-4" style={{ backgroundColor: statusBackground(event.status) }}>{statusLabels[event.status]}</span>
    </div>
    <div className="flex flex-col gap-3 text-sm font-medium leading-5 text-[#605e64]">
      {venue && <p className="flex items-start gap-2"><img src={hubPin} alt="" />{venue}</p>}
      <p className="flex items-center gap-2"><img src={hubDate} alt="" />{eventDates(event.startDate, event.endDate)}</p>
      <p className="flex items-center gap-2"><img src={hubPrice} alt="" />{eventPrice(event.entryFee)}</p>
    </div>
  </article>
  return <>
    <div className="md:hidden">{tournamentCard}</div>
    <div className="hidden md:block">{summary}</div>
  </>
}

function EventHub({ clubId, event, loadError, inactive }: {
  clubId: string; event: ClubEventDetail; loadError: ReactNode; inactive: boolean
}) {
  const navigate = useNavigate()
  const cache = useQueryClient()
  const [sheet, setSheet] = useState(false)
  const [desktopSheet, setDesktopSheet] = useState(false)
  const closeSheet = useCallback(() => setSheet(false), [])
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [generation, setGeneration] = useState(false)
  const divisions = useDivisions(clubId, event.id)
  const active = activeDivisions(divisions.data ?? [])
  const canGenerate = !inactive && event.status === 'INSCRIPTION_CLOSED'
  const schedulesPending = event.status === 'IN_PROGRESS' && event.schedulingMode === 'MANUAL'
    && active.some(division => division.status === 'IN_PROGRESS' && (division.unscheduledMatchCount ?? 0) > 0)
  const pending = useRef(false)
  const more = useRef<HTMLButtonElement>(null)
  const desktopMore = useRef<HTMLButtonElement>(null)
  const actions = useRegistrationActions(clubId, event.id)
  const notice = hubNotice(event)
  const cancellable = isCancellable(event.status)
  const edit = () => navigate(ROOT + '/' + event.id + '/edit')
  const requestCancel = () => { setError(false); setConfirm(true) }

  function dismissDialog() {
    setConfirm(false)
    requestAnimationFrame(() => (window.matchMedia('(min-width: 768px)').matches ? desktopMore : more).current?.focus())
  }

  async function cancel() {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError(false)
    try {
      const result = await clubEvents.cancel(clubId, event.id)
      await cache.cancelQueries({ queryKey: detailKey(clubId, event.id) })
      cache.setQueryData(detailKey(clubId, event.id), result)
      void cache.invalidateQueries({ queryKey: listKey(clubId) })
      void cache.invalidateQueries({ queryKey: publicTournamentKey })
      void cache.invalidateQueries({ queryKey: divisionsKey(clubId, event.id) })
      setConfirm(false)
    } catch {
      setError(true)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return <Shell title={canGenerate || (event.status === 'IN_PROGRESS' || event.status === 'PUBLISHED') ? event.name : 'Gestión del evento'}
    hub mobileTitle="Gestión del evento" back={() => navigate(ROOT)}
    footer={canGenerate && <Button size="lg" className="w-full rounded-lg bg-[#c9cf38]" disabled={!divisions.isSuccess || active.length === 0}
      aria-haspopup="dialog" onClick={() => setGeneration(true)}>Generar torneo</Button>}
    headerAction={<>
      {!loadError && actionsByStatus[event.status].length > 0 && <button type="button" ref={more}
        aria-label="Acciones del evento" aria-haspopup="dialog" aria-expanded={sheet}
        className="flex size-11 shrink-0 items-center justify-center rounded-lg md:hidden"
        onClick={() => { actions.clearError(); setSheet(true) }}><img src={hubMenu} alt="" /></button>}
      {(cancellable || event.status === 'PUBLISHED') && <button type="button" ref={desktopMore}
        aria-label="Acciones del evento" aria-haspopup="dialog" aria-expanded={desktopSheet}
        className="hidden size-11 shrink-0 items-center justify-center rounded-lg md:flex"
        disabled={actions.busy} onClick={() => setDesktopSheet(true)}><img src={hubMenu} alt="" /></button>}
    </>}>
    {loadError}
    {actions.publishedNow && event.status === 'PUBLISHED' && <PublishedEventSuccess eventId={event.id} eventName={event.name} />}
    <HubSummary event={event} schedulesPending={schedulesPending} />
    {schedulesPending && <div role="status" className="flex items-center gap-3 rounded-lg border border-[#ffdca8] bg-[#fcf4e6] p-3 md:hidden">
      <img src={hubScheduleNotice} alt="" className="shrink-0" />
      <div><strong className="block text-sm leading-5">Horarios a definir</strong>
        <p className="text-xs leading-4 text-[#605e64]">Quedan partidos sin programar. Asignalos desde la categoría que los tiene pendientes.</p></div>
    </div>}
    {notice && <div role="status" className="flex items-center gap-3 rounded-lg border border-[#e7e7e8] bg-[#f6f6f6] p-3">
      <img src={hubCancelled} alt="" />
      <div><strong className="block text-sm leading-5">{notice.title}</strong><p className="text-xs leading-4 text-[#605e64]">{notice.detail}</p></div>
    </div>}
    <div className="hidden md:contents"><EventRegistrationControls actions={actions} event={event} blocked={busy || inactive} /></div>
    <MobileEventActions event={event} actions={actions} categoryCount={divisions.isSuccess ? active.length : undefined}
      inactive={inactive} open={sheet && !loadError && actionsByStatus[event.status].length > 0} close={closeSheet}
      edit={edit} cancel={requestCancel} generate={() => setGeneration(true)} />
    <div id="event-categories" tabIndex={-1}><DivisionsSection clubId={clubId} event={event} inactive={inactive || actions.busy || busy} /></div>
    {desktopSheet && (cancellable || event.status === 'PUBLISHED') && <EventActionSheet event={event} close={() => setDesktopSheet(false)}
      edit={edit} cancel={() => { setDesktopSheet(false); requestCancel() }} />}
    {confirm && <CancelDialog event={event} busy={busy} error={error} close={dismissDialog} cancel={() => void cancel()} />}
    {generation && canGenerate && <TournamentGenerationDialog clubId={clubId} event={event} divisions={active}
      close={() => setGeneration(false)} />}
  </Shell>
}

function EventActionSheet({ event, close, edit, cancel }: {
  event: ClubEventDetail; close: () => void; edit: () => void; cancel: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useModalDialog(dialog)
  return <dialog ref={dialog} aria-labelledby="event-actions-heading"
    onCancel={event => { event.preventDefault(); close() }}
    onClick={event => { if (event.target === event.currentTarget) close() }}
    className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[85dvh] w-full max-w-xl rounded-t-[20px] bg-[#fefefe] p-0 text-[#120f18] shadow-2xl backdrop:bg-[#120f18]/40">
    <div className="px-5 pb-6 pt-2">
      <div aria-hidden className="mx-auto mb-4 h-1 w-9 rounded bg-[#c4c3c7]" />
      <h2 id="event-actions-heading" className="mb-2 text-lg font-semibold leading-7">Acciones del evento</h2>
      {canEditEvent(event.status) && <>
        {event.status === 'DRAFT' && event.divisionCount === 0 && <>
          <EventAction icon={menuPublish} label="Publicar" detail="Requiere al menos una categoría" />
        </>}
        <EventAction icon={menuEdit} label="Editar evento" detail="Nombre, sede y fechas" onClick={edit} />
      </>}
      {isCancellable(event.status) && <div className={canEditEvent(event.status) ? 'mt-2 border-t border-[#e7e7e8] pt-2' : ''}>
        <EventAction icon={menuCancel} label="Cancelar evento" detail="Pide confirmación · se conserva el historial" destructive onClick={cancel} />
      </div>}
    </div>
  </dialog>
}

function EventAction({ icon, label, detail, destructive = false, onClick }: {
  icon: string; label: string; detail: string; destructive?: boolean; onClick?: () => void
}) {
  return <button type="button" disabled={!onClick} onClick={onClick} className="flex min-h-[62px] w-full items-center gap-4 rounded-lg text-left enabled:hover:bg-[#f6f6f6]">
    <img src={icon} alt="" />
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className={'text-sm font-semibold ' + (destructive ? 'text-[#b51e15]' : onClick ? 'text-[#120f18]' : 'text-[#605e64]')}>{label}</span>
      <span className="text-xs leading-4 text-[#605e64]">{detail}</span>
    </span>
  </button>
}

function CancelDialog({ event, busy, error, close, cancel }: {
  event: ClubEventDetail; busy: boolean; error: boolean; close: () => void; cancel: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useModalDialog(dialog)
  return <dialog ref={dialog} aria-labelledby="cancel-event" onCancel={event => { event.preventDefault(); if (!busy) close() }}
    className="w-[calc(100%-24px)] max-w-[374px] rounded-2xl bg-[#fefefe] p-0 text-[#120f18] backdrop:bg-black/40">
    <header className="flex items-center justify-between border-b border-[#e7e7e8] p-4"><h2 id="cancel-event" className="font-semibold">¿Cancelar este evento?</h2><button disabled={busy} aria-label="Cerrar" onClick={close}><img src={modalClose} alt="" /></button></header>
    <div className="flex flex-col gap-4 p-4"><p className="font-semibold">{event.name}</p><p className="text-sm text-[#605e64]">El evento quedará cancelado. Se conservarán su historial y las inscripciones existentes.</p>
      {busy && <div className="md:hidden"><Banner tone="loading" title="Cancelando evento">Esperá un momento para conocer el resultado.</Banner></div>}
      {error && <Notice error><strong>No pudimos cancelar el evento.</strong> El evento conserva su estado. Volvé a intentar.</Notice>}
      <div className="flex gap-3 pt-3"><Button variant="secondary" className={secondary + ' flex-1'} disabled={busy} onClick={close}>Volver</Button><Button variant="secondary" className={danger + ' flex-1' + (busy ? ' disabled:opacity-100' : '')} loading={busy} loadingLabel="Cancelando evento" onClick={cancel}>Cancelar evento</Button></div>
    </div>
  </dialog>
}

function Wizard({ clubId, event }: { clubId: string; event?: ClubEventDetail }) {
  const navigate = useNavigate()
  const cache = useQueryClient()
  const { step, setStep, draft, setDraft, calendar, preview, infrastructure } = useEventWizard(clubId, event)
  const registration = useRegistrationWindow(event, true)
  const [showVenues, setShowVenues] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [flyerUploading, setFlyerUploading] = useState(false)
  const [plan, setPlan] = useState<DivisionPlan>(initialPlan)
  const pending = useRef(false)
  const options = infrastructure.data ?? []
  const selected = options.filter(venue => draft.venueIds.includes(venue.id))
  const available = availableInfrastructure(draft, options)
  const removedResources = available.venueIds.length !== draft.venueIds.length ||
    available.courtIds.length !== draft.courtIds.length
  const set = (values: Partial<EventDraft>) => setDraft(value => ({ ...value, ...values }))
  const back = () => {
    if (pending.current) return
    if (step > 1) setStep(step - 1)
    else navigate(event ? ROOT + '/' + event.id : ROOT)
  }
  async function next() {
    if (pending.current || flyerUploading) return
    if (step === 1 && !validEventDates(draft)) {
      setInvalid(true)
      return
    }
    if (step === 1 && registration.draftError) {
      setInvalid(true)
      return
    }
    if (step < 3) {
      setStep(step + 1)
      return
    }
    if (!event) {
      setPlan(value => ({ ...resumePlan(value), step: 4 }))
      setStep(4)
      return
    }
    pending.current = true
    setBusy(true)
    setError(false)
    try {
      const saved = await clubEvents.update(clubId, event.id, { ...eventWrite(draft), ...registration.draftWindow })
      await cache.cancelQueries({ queryKey: detailKey(clubId, event.id) })
      cache.setQueryData(detailKey(clubId, event.id), saved)
      void cache.invalidateQueries({ queryKey: listKey(clubId) })
      void cache.invalidateQueries({ queryKey: publicTournamentKey })
      navigate(ROOT + '/' + event.id, { replace: true })
    } catch {
      setError(true)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  if (step === 4 && !event) return <DivisionWizard clubId={clubId} draft={draft} registration={registration.draftWindow} back={back} plan={plan} setPlan={setPlan} />
  const disabled = step === 1 && flyerUploading || step === 2 && !draft.playCalendarPreset || step === 3 &&
    (!infrastructure.data || !validInfrastructure(draft, infrastructure.data))
  return <Shell title={event ? 'Editar evento' : 'Crear evento'} wizard back={back}
    footer={step < 4 && <div className="flex flex-col gap-2">{event && <Button variant="secondary" className={secondary} disabled={busy} onClick={() => navigate(ROOT + '/' + event.id)}>Volver sin guardar</Button>}<Button className={primary + (busy ? ' max-md:disabled:opacity-100' : '')} disabled={disabled} loading={busy} loadingLabel="Guardando evento" onClick={() => void next()}>{event && step === 3 ? 'Guardar' : 'Siguiente'}</Button></div>}>
    <p className="text-sm text-[#605e64]">Paso {step} de {event ? 3 : 6}</p>
    {step === 1 && <>
      <h2 className="text-base font-semibold">Datos del evento</h2>
      <label className="text-sm font-medium">Nombre del evento <span className="text-red-600">*</span>
        <Input className={field} required maxLength={255} value={draft.name} onChange={event => set({ name: event.target.value })} /></label>
      <EventDateField className={field} labelClassName="text-sm font-medium" label="Fecha de inicio"
        required showRequired value={draft.startDate} onValueChange={startDate => set({ startDate })} />
      <EventDateField className={field} labelClassName="text-sm font-medium" label="Fecha de finalización"
        required showRequired min={draft.startDate || undefined} value={draft.endDate} onValueChange={endDate => set({ endDate })} />
      {invalid && !validEventDates(draft) && <Notice error>Completá el nombre y las fechas. La fecha de finalización debe ser igual o posterior al inicio.</Notice>}
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 text-base font-semibold">Ventana de inscripción (opcional)</legend>
        <RegistrationWindowFields form={registration} optional />
        {invalid && registration.draftError && <Notice error>{registration.draftError}</Notice>}
      </fieldset>
      <EventFlyerField clubId={clubId} flyerUrl={draft.flyerUrl} position={draft.flyerPositionY ?? 50} onUploadingChange={setFlyerUploading}
        onUploaded={(media, position) => setDraft(value => withUploadedFlyer(value, media, position))}
        onRemove={() => setDraft(value => withoutFlyer(value, event))} />
    </>}
    {step === 2 && <fieldset className="flex flex-col gap-3"><legend className="mb-3 text-base font-semibold">Calendario de juego</legend>
      <p className="text-sm text-[#605e64]">{eventDates(draft.startDate, draft.endDate)} · Horario base del club</p>
      {presets.map(preset => <label key={preset.value} className={'flex min-h-16 cursor-pointer items-center justify-between rounded-xl p-3 pr-8 ' + (draft.playCalendarPreset === preset.value ? 'bg-[#f8f8e9]' : 'bg-[#fdfdfc]')}>
        <span><span className="block text-base font-semibold">{preset.title}</span><span className="block text-sm text-[#605e64]">{preset.subtitle}</span></span>
        <input type="radio" name="play-calendar" value={preset.value} checked={draft.playCalendarPreset === preset.value} onChange={() => set({ playCalendarPreset: preset.value })} className="h-5 w-5 accent-[#a9b12b]" />
      </label>)}
      {draft.playCalendarPreset === 'CUSTOM' && <Notice>{customNotice}</Notice>}
      {preview.isFetching && <p role="status" className="text-sm">Consultando horarios…</p>}
      {preview.isError && <Retry retry={() => void preview.refetch()}>No pudimos consultar los horarios.</Retry>}
      {calendar && draft.playCalendarPreset !== 'CUSTOM' && <Notice success={calendar.status === 'COMPLETE'}>
        <strong>{calendar.status === 'COMPLETE' ? 'Calendario completo' : 'Horarios a confirmar'}</strong>
        {calendar.days.slice(0, 3).map(day => <span className="block" key={day.date}>{eventDates(day.date, day.date)} · {day.intervals.map(interval => interval.open.slice(0, 5) + '–' + interval.close.slice(0, 5)).join(' y ')}</span>)}
      </Notice>}
    </fieldset>}
    {step === 3 && <>
      <h2 className="text-base font-semibold">Sedes y canchas</h2>
      <p className="text-sm text-[#605e64]">Seleccioná al menos una sede y una cancha para continuar.</p>
      {infrastructure.isPending && <p role="status" className="text-sm">Cargando sedes y canchas…</p>}
      {infrastructure.isError && <Retry retry={() => void infrastructure.refetch()}>No pudimos cargar las sedes.</Retry>}
      {infrastructure.data?.length === 0 && <Notice>No hay sedes activas en el club.</Notice>}
      {infrastructure.data && infrastructure.data.length > 0 && <>
        <p className="text-sm text-[#605e64]">{selected.length} sedes · {draft.courtIds.length} canchas seleccionadas</p>
        <Button variant="secondary" className={secondary} aria-expanded={showVenues} onClick={() => setShowVenues(!showVenues)}>Agregar sede</Button>
        {showVenues && <fieldset className="flex flex-col gap-3 rounded-2xl bg-[#f6f7f8] p-4"><legend className="text-sm font-semibold">Sedes del club</legend>
          {infrastructure.data.map(venue => <label key={venue.id} className="flex items-center gap-3 text-sm"><input className="accent-[#a9b12b]" type="checkbox" checked={draft.venueIds.includes(venue.id)} onChange={() => setDraft(value => toggleVenue(value, venue))} />{venue.name}</label>)}
        </fieldset>}
        {selected.map(venue => <fieldset disabled={busy} key={venue.id} className="flex flex-col rounded-2xl bg-[#f6f7f8] p-3">
          <h3 className="font-semibold">{venue.name} · {venue.courts.length} canchas</h3>
          {venue.courts.length === 0 && <p className="py-2 text-sm text-[#605e64]">Esta sede no tiene canchas activas.</p>}
          {venue.courts.map(court => <label key={court.id} className="flex min-h-14 items-center gap-6 pl-4 text-sm text-[#605e64]"><input type="checkbox" className="h-[18px] w-[18px] accent-[#a9b12b]" checked={draft.courtIds.includes(court.id)} onChange={() => setDraft(value => ({ ...value, courtIds: toggleChoice(value.courtIds, court.id) }))} />{court.name}</label>)}
        </fieldset>)}
        {removedResources && <Retry retry={() => set(available)}>Hay recursos que ya no están disponibles.</Retry>}
      </>}
      {error && <Notice error>No pudimos guardar el evento. Tus cambios siguen disponibles para reintentar.</Notice>}
    </>}
  </Shell>
}
