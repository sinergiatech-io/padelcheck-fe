import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { divisionsKey } from './use-divisions'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { SectionLoading } from '@/components/ui/loading-spinner'
import { useAuth } from '@/context/AuthContext'
import { useModalDialog } from '@/lib/modal-dialog'
import { PlayerPersonIcon } from '@/components/icons/PlayerPersonIcon'
import trashIcon from '@/assets/club/trash.svg'
import editIcon from '@/assets/venues/edit-court.svg'
import modalClose from '@/assets/club-events/modal-close.svg'
import pairPlayer from '@/assets/club-events/pair-selected-player.svg'
import pairRejected from '@/assets/club-events/pair-rejected.svg'
import pairSearch from '@/assets/club-events/pair-search.svg'
import { Banner } from './division-ui'
import { CreatePlayerForm } from './CreatePlayerForm'
import { savedTitle, type Division } from './division-model'
import { formatPlayerSearchCategory, formatPlayerSearchLabel } from '@/lib/player-search-label'
import type { ClubEventDetail } from './event-model'
import './division-registration-motion.css'
import {
  useChangeClubEntry, useCreateClubPair, usePairPlayerSearch, useDivisionEntries, useSetEntryPlayerPayment,
  type Entry, type EntryChangeNotice, type EntryScope, type PairPlayer, type PlayerPayment,
} from './club-pair-registration'

function PlayerPaymentControl({ scope, entryId, playerId, name, payment }: {
  scope: EntryScope; entryId: string; playerId: string; name: string; payment: PlayerPayment
}) {
  const mutation = useSetEntryPlayerPayment(scope, entryId, playerId)
  const status = payment.paid ? 'Pago' : 'Impago'
  const action = payment.paid ? 'Desmarcar pago' : 'Marcar pago'
  return <>
    <Button type="button" variant="ghost" size="sm"
      className={'min-h-10 w-20 rounded-xl font-semibold ' +
        (payment.paid ? 'bg-[#eef0c1] text-[#414600] hover:bg-[#e5e8a0] active:bg-[#dce07b]'
          : 'bg-[#f4f3f5] text-[#48474e] hover:bg-[#e7e7e8] active:bg-[#dedde0]')}
      aria-label={status + ' de ' + name + '. ' + action}
      loading={mutation.isPending} loadingLabel={'Guardando pago de ' + name}
      onClick={() => mutation.mutate(!payment.paid)}>{status}</Button>
    {mutation.isError && <p role="alert" className="col-span-full text-xs text-[#b32222]">No pudimos guardar el pago. Volvé a intentar.</p>}
  </>
}

export function ClubCategoryEntries({ clubId, event, division, inactive }: {
  clubId: string; event: ClubEventDetail; division: Division; inactive: boolean
}) {
  const { user } = useAuth()
  const admin = user?.accessContexts?.some(context => context.activity === 'CLUB' && context.clubId === clubId && context.role === 'CLUB_ADMIN') ?? false
  const canChange = !inactive && division.status !== 'CANCELLED'
  const open = canChange && event.status === 'INSCRIPTION_OPEN' && division.status === 'INSCRIPTION_OPEN'
  const readOnly = !open && !(canChange && event.status === 'INSCRIPTION_CLOSED' && division.status === 'INSCRIPTION_CLOSED')
  return <DivisionRegistration key={division.id} scope={{ clubId, eventId: event.id, divisionId: division.id }}
    divisionTitle={savedTitle(division)} maxPairs={division.maxPairs} substitutesAllowed={division.substitutesAllowed}
    readOnly={readOnly} open={open} admin={admin} />
}

function DivisionRegistration({ scope, open, readOnly = false, admin, divisionTitle, maxPairs, substitutesAllowed }: {
  scope: EntryScope; open: boolean; readOnly?: boolean; admin: boolean; divisionTitle: string; maxPairs: number; substitutesAllowed: boolean
}) {
  const entries = useDivisionEntries(scope)
  const cache = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [change, setChange] = useState<{ entry: Entry; editing: boolean } | null>(null)
  const [notice, setNotice] = useState<EntryChangeNotice | null>(null)
  const [promotedId, setPromotedId] = useState<string | null>(null)
  const changeRevision = useRef(0)
  const opener = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!promotedId) return
    const timeout = window.setTimeout(() => setPromotedId(null), 450)
    return () => window.clearTimeout(timeout)
  }, [promotedId])
  const confirmed = entries.data?.filter(entry => entry.status === 'CONFIRMED') ?? []
  const waiting = (entries.data?.filter(entry => entry.status === 'WAITLIST') ?? [])
    .sort((a, b) => (a.waitlistPosition ?? 0) - (b.waitlistPosition ?? 0))
  const cancelled = readOnly ? entries.data?.filter(entry => entry.status === 'CANCELLED') ?? [] : []
  const full = !!entries.data && confirmed.length >= maxPairs
  const canCountPayments = entries.data && confirmed.every(entry => entry.player1Payment && entry.player2Payment)
  const paid = confirmed.reduce((total, entry) =>
    total + Number(entry.player1Payment?.paid ?? false) + Number(entry.player2Payment?.paid ?? false), 0)
  const unpaid = confirmed.length * 2 - paid

  function done(result: EntryChangeNotice) {
    setNotice(result)
    setChange(null)
    const revision = ++changeRevision.current
    const waitingIds = result.promotedWaitlist ? new Set(waiting.map(entry => entry.id)) : null
    setPromotedId(null)
    void entries.refetch().then(fresh => {
      if (!waitingIds || !fresh.isSuccess || revision !== changeRevision.current) return
      const promoted = fresh.data.filter(entry => entry.status === 'CONFIRMED' && waitingIds.has(entry.id))
      // Cancellation reports whether a promotion happened, not its ID. Don't guess if multiple statuses changed.
      if (promoted.length === 1) setPromotedId(promoted[0].id)
    })
    void cache.invalidateQueries({ queryKey: divisionsKey(scope.clubId, scope.eventId) })
  }

  function pairs(list: NonNullable<typeof entries.data>) {
    return <ul className="grid gap-2">
      {list.map((entry, index) => <li key={entry.id} className="grid gap-3 rounded-2xl border border-[#dedde0] bg-white p-4 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[#787e13]">#{entry.waitlistPosition ?? index + 1}</span>
          {entry.status === 'CONFIRMED' && <span
            className={'rounded-full bg-[#eef0c1] px-2.5 py-1 text-xs font-semibold text-[#414600]' +
              (promotedId === entry.id ? ' club-pair-status--promoted' : '')}>Confirmada</span>}
        </div>
        <ul className="divide-y divide-[#e7e7e8]">
          {[
            { id: entry.player1Id, name: entry.player1Name || 'Jugador 1', payment: entry.player1Payment },
            { id: entry.player2Id, name: entry.player2Name || 'Jugador 2', payment: entry.player2Payment },
          ].map((player, slot) => <li key={player.id || slot}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-2 first:pt-0 last:pb-0">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f8f8e5]"><img src={pairPlayer} alt="" /></span>
              <strong className="min-w-0 break-words">{player.name}</strong>
            </div>
            {player.payment && (entry.status === 'CANCELLED'
              ? <span className="w-20 text-center text-xs font-semibold text-[#605e64]">{player.payment.paid ? 'Pago' : 'Impago'}</span>
              : <PlayerPaymentControl scope={scope} entryId={entry.id} playerId={player.id} name={player.name} payment={player.payment} />)}
          </li>)}
        </ul>
        {!readOnly && <div className="grid grid-cols-2 gap-3">
          <Button type="button" className="h-10 rounded-xl bg-[#fcebec] px-2 text-[#b32222] hover:bg-[#fadbdc]"
            variant="ghost" onClick={() => setChange({ entry, editing: false })}>
            <img src={trashIcon} alt="" className="size-6 shrink-0" /> Eliminar
          </Button>
          <Button type="button" className="h-10 rounded-xl bg-[#fcf4e6] px-2 text-[#865400] hover:bg-[#f8e9cb]"
            variant="ghost" onClick={() => setChange({ entry, editing: true })}>
            <img src={editIcon} alt="" className="size-6 shrink-0" /> Editar
          </Button>
        </div>}
      </li>)}
    </ul>
  }

  return <section aria-labelledby="club-division-entries" className="flex flex-col gap-3">
    {!open && !readOnly && <Banner tone="info" title="Inscripción cerrada">Podés editar o cancelar parejas hasta generar zonas y cruces.</Banner>}
    {open && !readOnly && full && <Banner tone="info" title={substitutesAllowed ? 'Lista de espera' : 'Cupo completo'}>
      {substitutesAllowed ? 'Las nuevas altas van a lista de espera.' : 'Esta categoría no admite suplentes.'}
    </Banner>}
    {notice && <Banner tone={notice.tone} title={notice.title}>{notice.detail}</Banner>}
    <div className="flex items-center justify-between gap-2">
      <h3 id="club-division-entries" className="text-sm font-semibold">
        {entries.data ? 'Parejas confirmadas: ' + confirmed.length + ' / ' + maxPairs : 'Inscripciones'}
      </h3>
      {open && entries.isSuccess && (!full || substitutesAllowed) && <Button ref={opener} className="h-10 rounded-lg" type="button" onClick={() => {
        setNotice(null)
        setShowModal(true)
      }}>{full ? '+ Suplente' : 'Inscribir'}</Button>}
    </div>
    {canCountPayments && <p className="text-xs font-medium text-[#605e64]" aria-live="polite">
      Jugadores confirmados · {paid} {paid === 1 ? 'pago' : 'pagos'} · {unpaid} {unpaid === 1 ? 'impago' : 'impagos'}
    </p>}
    {entries.isPending && <SectionLoading label="Cargando inscripciones…" />}
    {entries.isError && <Banner tone="error" title="No pudimos cargar las inscripciones">
      <button type="button" className="underline" onClick={() => void entries.refetch()}>Reintentar</button>
    </Banner>}
    {entries.data && !confirmed.length && !waiting.length && !cancelled.length && <p className="text-sm text-[#605e64]">Todavía no hay parejas inscriptas.</p>}
    {!!confirmed.length && pairs(confirmed)}
    {!!waiting.length && <><h4 className="text-sm font-semibold">Lista de espera</h4>{pairs(waiting)}</>}
    {!!cancelled.length && <><h4 className="text-sm font-semibold">Inscripciones canceladas</h4>{pairs(cancelled)}</>}
    {!readOnly && showModal && <RegistrationDialog scope={scope} admin={admin && open} divisionTitle={divisionTitle} close={() => {
      setShowModal(false)
      requestAnimationFrame(() => opener.current?.focus())
    }} done={entry => {
      setShowModal(false)
      done(entry.status === 'WAITLIST'
        ? { tone: 'info', title: 'Pareja en lista de espera', detail: 'La pareja quedó como suplente.' }
        : { tone: 'success', title: 'Pareja confirmada', detail: 'La pareja ya está inscripta en esta categoría.' })
      requestAnimationFrame(() => opener.current?.focus())
    }} />}
    {!readOnly && change && <ChangeEntryDialog scope={scope} {...change} close={() => setChange(null)} done={done} />}
  </section>
}

function ChangeEntryDialog({ scope, entry, editing, close, done }: {
  scope: EntryScope; entry: Entry; editing: boolean; close: () => void; done: (notice: EntryChangeNotice) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { partner, setPartner, busy, error, submit } = useChangeClubEntry(scope, entry, done)
  useModalDialog(dialog)
  return <dialog ref={dialog} aria-labelledby="entry-change-title" onCancel={e => { e.preventDefault(); if (!busy) close() }}
    className="max-h-[85dvh] w-[calc(100%-28px)] max-w-[374px] overflow-auto rounded-2xl bg-white p-4 backdrop:bg-black/40">
    <form className="grid gap-4" onSubmit={e => { e.preventDefault(); void submit(editing) }}>
      <h2 id="entry-change-title" className="font-semibold">{editing ? 'Cambiar compañero' : '¿Eliminar inscripción?'}</h2>
      <p className="text-sm text-[#605e64]">{entry.displayName}</p>
      {editing && <PlayerSlot number={2} player={partner} excludeId={entry.player1Id} disabled={busy} select={setPartner} />}
      {error && <Banner tone="error" title={error} />}
      <div className="flex gap-3">
        <Button type="button" variant="secondary" className="flex-1" disabled={busy} onClick={close}>Volver</Button>
        <Button type="submit" variant={editing ? 'primary' : 'destructive'} className="flex-1" loading={busy}
          disabled={editing && !partner}>{editing ? 'Guardar' : 'Eliminar'}</Button>
      </div>
    </form>
  </dialog>
}

function RegistrationDialog({ scope, admin, divisionTitle, close, done }: {
  scope: EntryScope; admin: boolean; divisionTitle: string; close: () => void; done: (entry: Entry) => void
}) {
  const [inviteSlot, setInviteSlot] = useState<0 | 1 | null>(null)
  const [selectionNotice, setSelectionNotice] = useState<string | null>(null)
  const inviting = useRef(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const { players, select, busy, submitting, error, submit } = useCreateClubPair(scope, done)
  function leaveInvitation() {
    if (!inviting.current) setInviteSlot(null)
  }
  function acceptInvite(player: PairPlayer, created: boolean) {
    if (inviteSlot === null) return
    select(inviteSlot, player)
    setSelectionNotice(created ? 'Jugador creado. Podés continuar con la inscripción.' : 'Jugador seleccionado.')
    setInviteSlot(null)
  }
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} aria-labelledby="club-pair-title" aria-busy={busy}
    onCancel={event => { event.preventDefault(); if (inviteSlot !== null) leaveInvitation(); else if (!submitting.current) close() }}
    className="max-h-[calc(100dvh-24px)] w-[calc(100%-28px)] max-w-[374px] overflow-hidden rounded-2xl bg-[#fefefe] p-0 text-[#120f18] backdrop:bg-black/40">
    {inviteSlot !== null ? <CreatePlayerForm scope={scope} divisionTitle={divisionTitle} slot={inviteSlot}
      pending={inviting} teammateId={players[inviteSlot === 0 ? 1 : 0]?.playerId} close={leaveInvitation} done={acceptInvite} /> :
    <form className="flex max-h-[inherit] flex-col" onSubmit={event => { event.preventDefault(); setSelectionNotice(null); void submit() }}>
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#e5e5e5] pl-4 pr-2">
        <h2 id="club-pair-title" className="text-sm font-semibold">Nueva inscripción</h2>
        <button type="button" className="grid size-9 place-items-center" aria-label="Cerrar" disabled={busy} onClick={close}>
          <img src={modalClose} alt="" />
        </button>
      </header>
      <div className="flex min-h-0 flex-col gap-8 overflow-y-auto px-6 py-6">
        <p className="text-xs text-[#605e64]">{divisionTitle} · Nueva pareja</p>
        {error && <div className="flex flex-col gap-2">
          <Banner tone="error" title={error.title} icon={<img src={pairRejected} alt="" width={20} height={20} className="shrink-0" />}>
            {error.detail}
          </Banner>
          {error.planLimit && admin && <Link to="/club/plan" className="self-center px-4 py-2 text-sm font-semibold">Ver plan</Link>}
        </div>}
        {selectionNotice && <Banner tone="success" title={selectionNotice} />}
        <PlayerSlot number={1} player={players[0]} excludeId={players[1]?.playerId} disabled={busy}
          create={admin ? () => setInviteSlot(0) : undefined} select={player => { select(0, player); setSelectionNotice(null) }} />
        <PlayerSlot number={2} player={players[1]} excludeId={players[0]?.playerId} disabled={busy}
          create={admin ? () => setInviteSlot(1) : undefined} select={player => { select(1, player); setSelectionNotice(null) }} />
      </div>
      <footer className="mx-6 mb-7 flex shrink-0 gap-3 border-t border-[#e5e5e5] pt-4">
        <Button type="button" variant="secondary" className="h-10 flex-1 rounded-lg border-transparent bg-[#e7e7e8] font-medium text-[#605e64]" disabled={busy} onClick={close}>Cancelar</Button>
        <Button type="submit" className="h-10 flex-1 rounded-lg font-medium disabled:bg-[#eef0c1] disabled:text-[#605e64] disabled:opacity-100"
          loading={busy} loadingLabel="Confirmando inscripción…" disabled={busy || !players[0] || !players[1]}>Confirmar</Button>
      </footer>
    </form>}
  </dialog>
}

function PlayerSlot({ number, player, excludeId, disabled, select, create }: {
  number: number; player: PairPlayer | null; excludeId?: string; disabled: boolean
  select: (player: PairPlayer | null) => void; create?: () => void
}) {
  const [query, setQuery] = useState('')
  const search = usePairPlayerSearch(query, excludeId, !player && !disabled)
  const results = search.data?.items.filter(item => item.playerId !== excludeId) ?? []
  const id = 'club-pair-player-' + number
  return <div className="flex flex-col gap-4">
    <label htmlFor={player ? undefined : id} className="flex items-center gap-2 text-sm font-semibold">
      <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-[#f8f8e5] text-xs text-[#919619]">{number}</span>
      Jugador {number}
    </label>
    {player ? <div className="flex h-14 items-center gap-2 rounded-lg border border-[#b7bc33] bg-[#fafaeb] px-2">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#eef0c1]"><img src={pairPlayer} alt="" /></span>
      <div className="min-w-0 flex-1">
        <strong className="block truncate text-sm font-semibold">{player.firstName} {player.lastName}</strong>
        {formatPlayerSearchCategory(player) && <span className="block truncate text-xs text-[#605e64]">{formatPlayerSearchCategory(player)}</span>}
      </div>
      <button type="button" className="grid size-9 place-items-center" aria-label={'Quitar jugador ' + number}
        disabled={disabled} onClick={() => select(null)}><img src={modalClose} alt="" /></button>
    </div> : <div className="flex flex-col gap-1">
      <div className="flex h-14 items-center gap-2 rounded-lg border border-[#b7bc33] px-4 focus-within:ring-2 focus-within:ring-[#919619]">
        <img src={pairSearch} alt="" width={24} height={24} />
        <input id={id} className="club-pair-touch-input min-w-0 flex-1 bg-transparent text-sm outline-none" role="searchbox" inputMode="search" placeholder="Buscar jugador…"
          value={query} disabled={disabled} autoComplete="off" onChange={event => setQuery(event.target.value)} />
      </div>
      {query.trim().length >= 2 && search.isFetching && <p role="status" className="px-2 py-1 text-sm">Buscando…</p>}
      {search.isError && <button type="button" className="p-2 text-left text-sm underline" onClick={() => void search.refetch()}>
        No pudimos buscar jugadores. Reintentar
      </button>}
      {search.isSuccess && results.length === 0 && <div role="status" className="mt-3 rounded-lg border border-[#e7e7e8] bg-[#f6f6f6] p-3 text-sm">
        <strong className="font-semibold">Sin resultados</strong>
        <p className="text-[#605e64]">No encontramos jugadores.</p>
      </div>}
      {results.length > 0 && <ul className="max-h-40 overflow-auto rounded-lg border">
        {results.map(item => <li key={item.playerId}>
          <button type="button" className="flex min-h-10 w-full items-center gap-2 p-2 text-left text-sm hover:bg-[#fafaeb]"
            onClick={() => { select(item); setQuery('') }}><PlayerPersonIcon size={16} />
            <span className="min-w-0 break-words">{formatPlayerSearchLabel(item)}{item.city && <small className="block text-[#605e64]">{item.city}</small>}</span>
          </button>
        </li>)}
      </ul>}
      {create && <Button type="button" variant="ghost" disabled={disabled} onClick={create} className="mt-2">Crear jugador</Button>}
    </div>}
  </div>
}
