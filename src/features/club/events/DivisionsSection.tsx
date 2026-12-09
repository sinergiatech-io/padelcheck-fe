import { canEditEvent } from './event-model'
import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Ban } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { publicTournamentKey } from '@/features/public-tournaments/api'
import hubEmpty from '@/assets/club-events/hub-empty.svg'
import modalClose from '@/assets/club-events/modal-close.svg'
import pairIcon from '@/assets/club-events/generation-pairs.svg'
import fixtureArrow from '@/assets/club-events/generation-arrow.svg'
import editIcon from '@/assets/club-events/menu-edit.svg'
import removeIcon from '@/assets/club-events/division-remove.svg'
import addIcon from '@/assets/club-events/division-add.svg'
import { Shell, danger, primary, secondary } from './EventShell'
import { divisionApi } from './division-api'
import { ClubCategoryEntries } from './DivisionRegistration'
import { entriesKey } from './club-pair-registration'
import {
  activeDivisions, catalogNames, savedTitle, criterionLabel, divisionTitle, divisionWrite, emptySelection, errorCode, limitReason, planLimitRemaining,
  remainingQuota, savedCatalog, selectionSize, selectionSummary, toSelection, toWrites, validCriterion, validMaxPairs,
  validSelection, type Division, type Selection,
} from './division-model'
import { Banner, CardAction, CardActions, CatalogState, CriterionFields, DivisionCard, LimitBanner, QuotaFields } from './division-ui'
import { statusLabels, type ClubEventDetail } from './event-model'
import { categoryCount } from './hub-model'
import { categoryFixtureHint, categoryHint, categoryOccupancy } from './event-hub-actions'
import { minimumConfirmedPairs, pairsLabel } from './tournament-generation'
import { detailKey, listKey } from './use-club-events'
import { divisionsKey, limitKey, useCatalog, useDivisionLimit, useDivisions } from './use-divisions'
import { useModalDialog } from '@/lib/modal-dialog'

const ROOT = '/club/events'

function useAdmin(clubId: string) {
  const { user } = useAuth()
  return user?.accessContexts?.find(context => context.activity === 'CLUB' && context.clubId === clubId)?.role === 'CLUB_ADMIN'
}

function useRefreshEvent(clubId: string, eventId: string) {
  const cache = useQueryClient()
  return () => Promise.all([
    cache.invalidateQueries({ queryKey: divisionsKey(clubId, eventId) }),
    cache.invalidateQueries({ queryKey: limitKey(clubId, eventId) }),
    cache.invalidateQueries({ queryKey: detailKey(clubId, eventId) }),
    cache.invalidateQueries({ queryKey: listKey(clubId) }),
  ])
}

/** Hub «Categorías» (KAN-254 vocabulary): loading, error + retry, empty, one/many, cancelled history. */
export function DivisionsSection({ clubId, event, inactive }: { clubId: string; event: ClubEventDetail; inactive: boolean }) {
  const navigate = useNavigate()
  const location = useLocation()
  const admin = useAdmin(clubId)
  const editable = !inactive && canEditEvent(event.status)
  const registrationClosed = event.status === 'INSCRIPTION_CLOSED'
  const divisions = useDivisions(clubId, event.id)
  const limit = useDivisionLimit(clubId, event.id, editable)
  const refresh = useRefreshEvent(clubId, event.id)
  const [cancelling, setCancelling] = useState<Division | null>(null)
  const [cancelled, setCancelled] = useState(false)
  const saved = (location.state as { divisionSaved?: boolean } | null)?.divisionSaved === true
  const opener = useRef<HTMLButtonElement | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  const all = divisions.data ?? []
  const active = activeDivisions(all)
  const mustKeepDivision = event.status === 'PUBLISHED' && active.length === 1
  const history = all.filter(division => division.status === 'CANCELLED')
  const remaining = remainingQuota(limit.data, active.length)
  const atLimit = editable && remaining === 0
  const base = ROOT + '/' + event.id + '/divisions'

  return <section aria-label="Categorías" className="flex flex-col gap-3">
    {saved && !cancelled && <Banner tone="success" title="Cambios guardados">La categoría se actualizó.</Banner>}
    {cancelled && <Banner tone="success" title="Categoría cancelada">Podés consultarla en el historial del evento.</Banner>}
    <div className="flex items-center justify-between gap-2">
      <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold leading-6 md:leading-7">Categorías</h2>
      {divisions.isSuccess && active.length > 0
        && <span className={'text-xs text-[#605e64] ' + (['INSCRIPTION_CLOSED', 'IN_PROGRESS'].includes(event.status) ? 'md:hidden' : '')}>{categoryCount(active.length)}</span>}
    </div>
    {divisions.isSuccess && active.length > 0 && <p className="text-xs leading-4 text-[#605e64] md:hidden">{categoryHint[event.status]}</p>}
    {divisions.isPending && <Banner tone="loading" title="Cargando categorías">Estamos consultando la configuración del evento.</Banner>}
    {divisions.isError && <>
      <Banner tone="error" title="No pudimos cargar las categorías">Volvé a intentar para consultar y gestionar las categorías.</Banner>
      <Button variant="secondary" className={secondary} onClick={() => void divisions.refetch()}>Reintentar</Button>
    </>}
    {divisions.isSuccess && active.length === 0 && <div className="flex flex-col items-center gap-1 rounded-2xl border border-[#dedde0] bg-[#fefefe] p-2 text-center text-sm text-[#605e64]">
      <img src={hubEmpty} alt="" /><p className="font-medium">{history.length > 0 ? 'No hay categorías activas' : 'Todavía no hay categorías'}</p>
      {editable && <p className="max-w-48 text-left text-xs leading-4">Agregá una categoría para publicar el evento o abrir la inscripción.</p>}
    </div>}
    {(divisions.isError ? [] : active).map(division => {
      const title = savedTitle(division)
      const fixture = division.status === 'IN_PROGRESS' || division.status === 'FINISHED'
      const editCategory = () => navigate(base + '/' + division.id + '/edit')
      const cancelCategory = (button?: HTMLButtonElement) => {
        opener.current = button ?? (document.activeElement instanceof HTMLButtonElement ? document.activeElement : null)
        setCancelled(false)
        setCancelling(division)
      }
      const count = division.confirmedPairCount
      const closedActions = registrationClosed && division.status === 'INSCRIPTION_CLOSED' && <div className="px-[15px] pb-3">
        {count != null && count < minimumConfirmedPairs && <p className="text-xs text-[#b51e15]">
          Mínimo de {minimumConfirmedPairs} parejas confirmadas.
        </p>}
        {!inactive && <button type="button" aria-label={'Cancelar categoría ' + title}
          className="inline-flex min-h-11 items-center gap-2 rounded text-sm font-medium text-[#b51e15]"
          onClick={click => cancelCategory(click.currentTarget)}>
          <Ban size={16} aria-hidden="true" /> Cancelar categoría
        </button>}
      </div>
      const actions = <CardActions>
          {editable ? <>
            <CardAction label="Editar" aria={'Editar ' + title} onClick={editCategory} />
            <CardAction label="Cancelar categoría" disabled={mustKeepDivision} aria={'Cancelar categoría ' + title} onClick={() => cancelCategory()} />
            {mustKeepDivision && <p className="text-xs text-[#605e64]">Volvé a borrador para cancelar la última categoría.</p>}
          </> : <CardAction label="Consultar" aria={'Consultar ' + title} onClick={() => navigate(base + '/' + division.id)} />}
        </CardActions>
      let desktop
      if (fixture || event.status === 'INSCRIPTION_CLOSED') {
        const target = base + '/' + division.id + (fixture ? '/matches' : '')
        const pending = !inactive && division.status === 'IN_PROGRESS' && event.schedulingMode === 'MANUAL'
          && (division.unscheduledMatchCount ?? 0) > 0
        desktop = <article className="rounded-2xl border border-[#e7e7e8] bg-[#fefefe]">
          <button type="button" onClick={() => navigate(target)} className="flex w-full items-center justify-between gap-3 p-[15px] text-left">
            <span className="flex min-w-0 flex-col gap-2">
              <span className="text-base font-semibold">{title}</span>
              <span className="flex items-center gap-2 text-sm font-medium text-[#605e64]">
                <img src={pairIcon} alt="" />
                <span>{pairsLabel(division, !fixture)}
                  {fixture && <span className={pending ? 'sr-only' : 'font-semibold text-[#646719]'}> · Ver fixture</span>}
                </span>
              </span>
            </span>
            <img src={fixtureArrow} alt="" />
          </button>
          {pending && <div className="px-[15px] pb-[15px]">
            <Button size="lg" className="w-full rounded-lg bg-[#c9cf38]" onClick={() => navigate(target + '/unscheduled')}>Asignar horarios</Button>
          </div>}
          {closedActions}
        </article>
      } else desktop = <div className="flex flex-col gap-2">
        <DivisionCard title={title} maxPairs={division.maxPairs} type={criterionLabel(division)} substitutes={division.substitutesAllowed} />
        {actions}
      </div>
      const mobileTarget = base + '/' + division.id + (fixture ? '/matches' : '')
      const unscheduled = event.status === 'IN_PROGRESS' && event.schedulingMode === 'MANUAL'
        ? division.unscheduledMatchCount ?? 0 : 0
      return <div key={division.id}>
        <article className="rounded-2xl border border-[#e7e7e8] bg-[#fefefe] md:hidden">
          <Link to={mobileTarget} className="flex items-center justify-between gap-3 p-[15px]">
            <span className="flex min-w-0 flex-col gap-2">
              <span className="break-words text-base font-semibold">{title}</span>
              <span className="flex items-center gap-2 text-sm font-medium text-[#605e64]">
                <img src={pairIcon} alt="" className="shrink-0" />
                <span>{categoryOccupancy(division, event.status)}{fixture && categoryFixtureHint(event.status, unscheduled)}</span>
              </span>
            </span>
            <img src={fixtureArrow} alt="" className="shrink-0" />
          </Link>
          {!inactive && unscheduled > 0 && <div className="px-[15px] pb-[15px]">
            <Button asChild size="lg" className="w-full rounded-lg"><Link to={mobileTarget + '/unscheduled'}>Asignar horarios</Link></Button>
          </div>}
          {closedActions}
          {editable && <div className="border-t border-[#e7e7e8] px-4 py-2">
            <div className="flex items-center gap-2">
              <div className="flex-1 text-xs text-[#605e64]">{criterionLabel(division)} · {division.substitutesAllowed ? 'Admite suplentes' : 'Sin suplentes'}</div>
              <button type="button" className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#fff5e7]"
                aria-label={'Editar ' + title} onClick={editCategory}><img src={editIcon} alt="" /></button>
              <button type="button" className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#fdecec] disabled:opacity-50"
                aria-label={'Cancelar categoría ' + title} disabled={mustKeepDivision} onClick={event => cancelCategory(event.currentTarget)}>
                <img src={removeIcon} alt="" />
              </button>
            </div>
            {mustKeepDivision && <p className="pt-1 text-xs text-[#605e64]">Volvé a borrador para cancelar la última categoría.</p>}
          </div>}
        </article>
        <div className="hidden md:block">{desktop}</div>
      </div>
    })}
    {history.length > 0 && <div className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-[#605e64]">Canceladas</h3>
      {history.map(division => <DivisionCard key={division.id} muted title={savedTitle(division)} maxPairs={division.maxPairs}
        type={criterionLabel(division)} substitutes={division.substitutesAllowed}
        footer={<p className="border-t border-[#e7e7e8] px-4 py-3 text-xs leading-4 text-[#605e64]"><strong className="block text-sm text-[#b51e15]">Categoría cancelada</strong>Historial conservado. Las demás categorías no cambian.</p>} />)}
    </div>}
    {editable && divisions.isSuccess && <Button variant="secondary" className={secondary + ' group disabled:bg-[#eef0c1] disabled:text-[#605e64] disabled:opacity-100'}
      disabled={atLimit} onClick={() => navigate(base + '/new')}>
      <img src={addIcon} alt="" width={24} height={24} className="group-disabled:grayscale" />
      Agregar categoría
    </Button>}
    {atLimit && limit.data && <LimitBanner admin={admin} reason={limitReason(limit.data.limit ?? 0, limit.data.planCode, 'hub')} />}
    {cancelling && <CancelDivisionDialog clubId={clubId} eventId={event.id} division={cancelling} registrationClosed={registrationClosed}
      close={() => { setCancelling(null); opener.current?.focus() }}
      done={() => { setCancelling(null); setCancelled(true); requestAnimationFrame(() => heading.current?.focus()); void refresh() }} />}
  </section>
}

function CancelDivisionDialog({ clubId, eventId, division, registrationClosed, close, done }: {
  clubId: string; eventId: string; division: Division; registrationClosed: boolean; close: () => void; done: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const pending = useRef(false)
  const cache = useQueryClient()
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const confirmed = division.confirmedPairCount
  const waitlisted = division.waitlistPairCount
  const countUnknown = confirmed == null || waitlisted == null
  const counts = [confirmed != null && confirmed > 0 && (confirmed === 1 ? '1 pareja confirmada' : confirmed + ' parejas confirmadas'),
    waitlisted != null && waitlisted > 0 && (waitlisted === 1 ? '1 pareja en espera' : waitlisted + ' parejas en espera')]
    .filter(Boolean).join(' y ')
  const title = savedTitle(division)
  useModalDialog(dialog)
  async function cancel() {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError(false)
    try {
      const result = await divisionApi.cancel(clubId, eventId, division.id)
      const key = divisionsKey(clubId, eventId)
      await cache.cancelQueries({ queryKey: key, exact: true })
      cache.setQueryData<Division[]>(key, list => list?.map(item => item.id === result.id ? result : item))
      void cache.invalidateQueries({ queryKey: publicTournamentKey })
      void cache.invalidateQueries({ queryKey: entriesKey(user?.userId, { clubId, eventId, divisionId: division.id }), exact: true })
      done()
    } catch {
      setError(true)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  return <dialog ref={dialog} aria-labelledby="cancel-division" aria-busy={busy}
    onCancel={event => { event.preventDefault(); if (!busy) close() }}
    className={'max-h-[90dvh] bg-[#fefefe] p-0 text-[#120f18] backdrop:bg-black/40 ' + (registrationClosed
      ? 'm-0 mt-auto w-full max-w-none rounded-t-2xl sm:m-auto sm:max-w-[420px] sm:rounded-2xl'
      : 'w-[calc(100%-24px)] max-w-[374px] rounded-2xl')}>
    <header className={registrationClosed ? 'px-4 pt-4' : 'flex items-center justify-between border-b border-[#e7e7e8] p-4'}>
      {registrationClosed && <div className="mb-4 h-1 w-10 rounded-full bg-[#dedede] sm:hidden" aria-hidden="true" />}
      <h2 id="cancel-division" className="text-lg font-semibold">{registrationClosed ? '¿Cancelar ' + title + '?' : '¿Cancelar esta categoría?'}</h2>
      {!registrationClosed && <button type="button" disabled={busy} aria-label="Cerrar" onClick={close}><img src={modalClose} alt="" /></button>}
    </header>
    <div className="flex flex-col gap-4 p-4">
      {registrationClosed ? <>
        <p className="text-sm text-[#605e64]">{countUnknown
          ? 'Se cancelarán todas las inscripciones activas de esta categoría.'
          : counts ? 'Se cancelarán las inscripciones de ' + counts + '.' : 'La categoría tiene 0 parejas inscriptas.'}</p>
        <p className="text-sm text-[#605e64]">La categoría quedará visible como cancelada.</p>
        {(countUnknown || counts !== '') && <p className="text-sm text-[#605e64]">Si hubo cobros, el club gestiona las devoluciones.</p>}
      </> : <>
        <p className="text-base font-semibold">{title}</p>
        <p className="text-sm text-[#605e64]">La categoría quedará visible en el historial del evento.</p>
      </>}
      {busy && <Banner tone="loading" title="Cancelando categoría">Esperá a que termine la operación.</Banner>}
      {error && <Banner tone="error" title="No pudimos confirmar la cancelación">Actualizá el evento o volvé a intentar.</Banner>}
      <div className="flex gap-3 pt-3">
        <Button variant="secondary" className={secondary + ' flex-1'} disabled={busy} onClick={close}>Volver</Button>
        <Button variant="secondary" className={(registrationClosed
          ? 'min-h-12 flex-[1.35] whitespace-normal rounded-lg border-0 bg-[#b51e15] text-white hover:bg-[#971a13]'
          : danger + ' flex-1') + (busy ? ' disabled:opacity-100' : '')} loading={busy}
          loadingLabel="Cancelando categoría" onClick={() => void cancel()}>
          {registrationClosed ? 'Confirmar cancelación' : 'Cancelar categoría'}
        </Button>
      </div>
    </div>
  </dialog>
}

/**
 * Hub add / edit / view of one category. DRAFT: configuration (KAN-77 3090:33678) then quota and
 * substitutes (3088:33060). Outside DRAFT the quota screen is read-only (3094:33750).
 */
export function DivisionScreen({ clubId, event, divisionId, inactive }: { clubId: string; event: ClubEventDetail; divisionId: string | null; inactive: boolean; }) {
  const navigate = useNavigate()
  const location = useLocation()
  const divisions = useDivisions(clubId, event.id)
  const division = divisionId ? divisions.data?.find(item => item.id === divisionId) : undefined
  const hub = ROOT + '/' + event.id
  const leave = () => navigate(hub, { replace: true })
  if (divisionId && divisions.isSuccess && !division) {
    return <Shell title="Consultar categoría" wizard back={leave}><Banner tone="error" title="No encontramos la categoría">Volvé al evento para ver sus categorías.</Banner></Shell>
  }
  if (divisionId && !division) {
    return <Shell title="Editar categoría" wizard back={leave}>
      {divisions.isPending && <Banner tone="loading" title="Cargando categoría">Estamos consultando la configuración del evento.</Banner>}
      {divisions.isError && <>
        <Banner tone="error" title="No pudimos cargar la categoría">Volvé a intentar para consultar y gestionar la categoría.</Banner>
        <Button variant="secondary" className={secondary} onClick={() => void divisions.refetch()}>Reintentar</Button>
      </>}
    </Shell>
  }
  const readOnly = inactive || !canEditEvent(event.status) || division?.status === 'CANCELLED' || !location.pathname.endsWith(divisionId ? '/edit' : '/new')
  if (!division && readOnly) return <Shell title="Agregar categoría" wizard back={leave}>
    <Banner tone="error" title="La acción no está disponible">Volvé al evento para ver su estado.</Banner>
  </Shell>
  if (division && readOnly) return <DivisionView clubId={clubId} event={event} division={division} inactive={inactive} leave={leave} />
  return <DivisionEditor key={division?.id ?? 'new'} clubId={clubId} event={event} division={division} leave={leave}
    activeCount={activeDivisions(divisions.data ?? []).length} />
}

function DivisionView({ clubId, event, division, inactive, leave }: { clubId: string; event: ClubEventDetail; division: Division; inactive: boolean; leave: () => void }) {
  const selection = toSelection([divisionWrite(division)])
  const readOnlyEntries = inactive || ['CANCELLED', 'FINISHED', 'IN_PROGRESS'].includes(event.status) || division.status === 'CANCELLED'
  const showRegistration = readOnlyEntries || event.status === 'INSCRIPTION_OPEN' || event.status === 'INSCRIPTION_CLOSED'
  return <Shell title="Consultar categoría" wizard back={leave} footer={<Button className={primary} onClick={leave}>Volver al evento</Button>}>
    <p className="text-xs text-[#605e64]">{division.status === 'CANCELLED' ? 'Categoría cancelada' : statusLabels[event.status]}</p>
    <h2 className="text-xl font-bold leading-7">{savedTitle(division)}</h2>
    <p className="text-sm font-medium text-[#605e64]">{selectionSummary(selection, savedCatalog(division))}</p>
    {showRegistration && <ClubCategoryEntries clubId={clubId} event={event} division={division} inactive={inactive} />}
    <QuotaFields selection={selection} set={() => undefined} touched={false} fixed />
  </Shell>
}

function DivisionEditor({ clubId, event, division, leave, activeCount }: {
  clubId: string; event: ClubEventDetail; division?: Division; leave: () => void; activeCount: number
}) {
  const navigate = useNavigate()
  const admin = useAdmin(clubId)
  const catalog = useCatalog()
  const limit = useDivisionLimit(clubId, event.id)
  const refresh = useRefreshEvent(clubId, event.id)
  const [selection, setSelection] = useState<Selection>(() => division ? toSelection([divisionWrite(division)]) : emptySelection())
  const [step, setStep] = useState<'config' | 'quota'>('config')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [overflow, setOverflow] = useState(false)
  const [rejected, setRejected] = useState<number | null>(null)
  const pending = useRef(false)
  const categories = catalog.data ?? []
  const editing = Boolean(division)
  const remaining = editing ? null : remainingQuota(limit.data, activeCount)
  const batchTooLarge = remaining !== null && selectionSize(selection) > remaining
  const reason = (left?: number) => limitReason(limit.data?.limit ?? 0, limit.data?.planCode ?? '', 'hub', left)
  const set = (next: Selection) => { setOverflow(false); setSelection(next) }

  function back() {
    if (pending.current) return
    if (step === 'quota') { setStep('config'); setFailed(null); return }
    leave()
  }

  async function save() {
    if (pending.current) return
    if (!validSelection(selection, categories)) { setTouched(true); return }
    pending.current = true
    setBusy(true)
    setFailed(null)
    setRejected(null)
    try {
      if (division) await divisionApi.update(clubId, event.id, division.id, toWrites(selection)[0])
      else await divisionApi.createBatch(clubId, event.id, toWrites(selection))
      await refresh()
      navigate(ROOT + '/' + event.id, { replace: true, state: { divisionSaved: editing } })
    } catch (error) {
      const left = planLimitRemaining(error)
      if (left !== null) {
        setRejected(left)
        void limit.refetch()
      } else {
        const code = errorCode(error)
        setFailed(code === 'EVENT_NOT_DRAFT' || code === 'DIVISION_NOT_DRAFT'
          ? 'El evento ya no está en borrador. Volvé al evento para ver su estado.'
          : 'Conservamos los cambios. Volvé a intentar.')
      }
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  const title = editing ? 'Editar categoría' : 'Agregar categoría'
  if (step === 'config') {
    return <Shell title={title} wizard back={back}
      footer={<Button className={primary} disabled={!catalog.isSuccess || !validCriterion(selection, categories) || batchTooLarge}
        onClick={() => setStep('quota')}>Continuar</Button>}>
      <p className="text-xs text-[#605e64]">Evento en borrador · Configuración</p>
      <h2 className="text-xl font-bold leading-7">{title}</h2>
      {!catalog.isSuccess && <CatalogState pending={catalog.isPending} error={catalog.isError} retry={() => void catalog.refetch()} genderType={selection.genderType} />}
      {catalog.isSuccess && <>
        <p className="text-sm font-medium text-[#605e64]">{editing ? 'Actualizá la configuración de esta categoría.' : 'Definí quiénes pueden competir.'}</p>
        <CriterionFields selection={selection} set={set} catalog={categories} single={editing}
          canAdd={next => remaining === null || next <= remaining} onOverflow={() => setOverflow(true)} />
        {(overflow || batchTooLarge) && remaining !== null && <LimitBanner admin={admin} reason={reason(remaining)} />}
      </>}
    </Shell>
  }
  const invalid = !validMaxPairs(selection.maxPairsText) || selection.substitutesAllowed === null
  return <Shell title={title} wizard back={back}
    footer={<div className="flex flex-col gap-2">
      <Button variant="secondary" className={secondary} disabled={busy} onClick={leave}>Volver sin guardar</Button>
      <Button className={primary + (busy ? ' max-md:disabled:opacity-100' : '')} disabled={invalid} loading={busy}
        loadingLabel="Guardando categoría" onClick={() => void save()}>{editing ? 'Guardar cambios' : 'Guardar categoría'}</Button>
    </div>}>
    <p className="text-xs text-[#605e64]">Evento en borrador</p>
    <h2 className="text-xl font-bold leading-7">{editing ? divisionTitle(toWrites(selection)[0], catalogNames(categories)) : 'Cupo de la categoría'}</h2>
    <p className="text-sm font-medium text-[#605e64]">{selectionSummary(selection, categories)}</p>
    {failed && <Banner tone="error" title="No pudimos guardar">{failed}</Banner>}
    {rejected !== null && <LimitBanner admin={admin} reason={reason(rejected)} />}
    <QuotaFields selection={selection} busy={busy} touched={touched || selection.maxPairsText !== ''} set={next => { setTouched(true); setSelection(next) }} />
  </Shell>
}
