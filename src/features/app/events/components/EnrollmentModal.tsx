import { X } from 'lucide-react'
import enrollmentPlayerIcon from '@/assets/ui/enrollment-player.svg'
import registrationPlayerIcon from '@/assets/ui/registration-player.svg'
import registrationConfirmedIcon from '@/assets/ui/registration-confirmed.svg'
import { SearchFieldIcon } from '@/components/icons/SearchFieldIcon'
import { useEffect, useRef, useState } from 'react'
import { ButtonLoadingContent } from '@/components/ui/button-loading-content'
import { cn } from '@/lib/utils'
import { withPlayerSearchCategory } from '@/lib/player-search-label'
import { useEnrollmentModal } from '../context/EnrollmentModalContext'
import { useEnrollmentForm } from '../hooks/use-enrollment-form'
import type { PartnerSearchScope } from '@/features/app/players/use-player-search'
import { useEnrollmentPlayer } from '../api/registration.api'
import { useEnrollmentSubmit } from '../hooks/use-enrollment-submit'
import { usePartnerSearch } from '../hooks/use-partner-search'
import type { EnrollablePlayer } from '../types'
import { RegistrationNotice } from './RegistrationNotice'

type EnrollmentModalProps = {
  eventId: string
  categoryId: string
  waitlist: boolean
}

function StepHeading({ step, label }: { step: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-500/10 text-caption font-bold text-primary-500">
        {step}
      </span>
      <p className="text-body-sm font-semibold text-dark-900">{label}</p>
    </div>
  )
}

function SelectedPlayerCard({
  player,
  clearable,
  onClear,
}: {
  player: EnrollablePlayer
  clearable: boolean
  onClear?: () => void
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-[#b7bc33] bg-[#fafaeb] p-2">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#eef0c1]">
          <img src={enrollmentPlayerIcon} alt="" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-body-sm font-semibold text-dark-900">{player.name}</p>
          {player.category && <p className="truncate text-caption text-dark-700">{player.category}</p>}
        </div>
      </div>
      {clearable ? (
        <button
          type="button"
          aria-label="Quitar jugador"
          onClick={onClear}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#605e64]"
        >
          <X className="h-6 w-6" />
        </button>
      ) : null}
    </div>
  )
}

function PartnerPicker({ scope, playerId, previousPartnerId, onSelect }: {
  scope: PartnerSearchScope
  playerId: string
  previousPartnerId?: string
  onSelect: (player: EnrollablePlayer) => void
}) {
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  const { results, players, loading } = usePartnerSearch(scope, query, expanded,
    previousPartnerId ? [playerId, previousPartnerId] : [playerId])

  return (
    <div className="relative">
      <label className="flex h-14 items-center gap-2 rounded-lg border border-[#929195] bg-surface px-4 focus-within:border-primary-500">
        <SearchFieldIcon size={24} color="#605e64" />
        <input
          type="search" aria-label="Buscar compañero" aria-expanded={expanded} aria-controls="enrollment-player-results"
          value={query} placeholder="Buscar jugador..." onFocus={() => setExpanded(true)}
          onChange={event => { setQuery(event.target.value); setExpanded(true) }}
          className="min-w-0 flex-1 bg-transparent text-body-sm outline-none"
        />
      </label>
      {expanded && (
        <div id="enrollment-player-results" className="mt-1 max-h-44 overflow-y-auto rounded-lg border border-divider bg-surface shadow-md">
          {loading && <p role="status" className="p-3 text-body-sm">Buscando jugadores…</p>}
          {!loading && results.isError && (
            <button type="button" onClick={() => void (results.isFetchNextPageError ? results.fetchNextPage() : results.refetch())} className="p-3 text-body-sm underline">No pudimos buscar jugadores. Reintentar</button>
          )}
          {!loading && results.isSuccess && players.length === 0 && <p role="status" className="p-3 text-body-sm">No encontramos jugadores.</p>}
          {players.map(player => (
            <button key={player.id} type="button" onClick={() => onSelect(player)} className="flex w-full items-center gap-3 border-b border-divider p-2 text-left">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-500/10"><img src={registrationPlayerIcon} alt="" /></span>
              <span className="min-w-0">
                <span className="block break-words text-body-sm font-semibold">{withPlayerSearchCategory(player.name, player.category ?? '')}</span>
                {player.location && <span className="block truncate text-caption text-dark-700">{player.location}</span>}
              </span>
            </button>
          ))}
          {results.hasNextPage && !results.isError && (
            <button type="button" disabled={results.isFetchingNextPage} onClick={() => void results.fetchNextPage()} className="p-3 text-body-sm underline">
              {results.isFetchingNextPage ? 'Cargando…' : 'Ver más jugadores'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function EnrollmentModal(props: EnrollmentModalProps) {
  const { isOpen } = useEnrollmentModal()
  return isOpen ? <EnrollmentDialog {...props} /> : null
}

function EnrollmentDialog({ eventId, categoryId, waitlist }: EnrollmentModalProps) {
  const { mode, registration, close } = useEnrollmentModal()
  const profile = useEnrollmentPlayer(mode !== 'cancel')
  const { partner, setPartner, canConfirm } = useEnrollmentForm(profile.data, registration)
  const flow = useEnrollmentSubmit(eventId, categoryId, close)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  const previousPartner = registration?.players.find(player => player.id !== profile.data?.id)
  const canSubmit = mode === 'cancel' ? registration?.isOwn : canConfirm && !profile.isError
  const title = mode === 'cancel' ? 'Cancelar inscripción' : mode === 'edit' ? 'Editar inscripción' : 'Nueva inscripción'
  const successTitle = flow.outcome?.type === 'waitlist' ? 'Inscripción recibida'
    : flow.outcome?.type === 'cancelled' ? 'Inscripción cancelada' : 'Ya estás inscripto'
  const submitLabel = mode === 'cancel' ? 'Cancelar inscripción' : 'Confirmar'
  const keepLabel = mode === 'cancel' ? 'Volver' : 'Cancelar'
  const locked = flow.submitting || Boolean(flow.error?.planLimit)
  const scope = { eventId, divisionId: categoryId, entryId: registration?.id }

  return (
    <dialog
      ref={dialog}
      onCancel={event => { event.preventDefault(); flow.close() }}
      onClick={event => { if (event.target === event.currentTarget) flow.close() }}
      aria-labelledby="enrollment-modal-title"
      className={cn(
        'm-auto w-[calc(100%-28px)] max-h-[calc(100%-2rem)] max-w-[375px] overflow-auto rounded-2xl bg-surface p-0 text-dark-900 shadow-lg backdrop:bg-black/40',
        flow.outcome?.type === 'confirmed' && 'h-full w-full max-h-none max-w-none rounded-none bg-[#120f18] text-white',
      )}
    >
      {flow.outcome?.type === 'confirmed' ? (
        <div className="mx-auto flex min-h-[100dvh] max-w-[402px] flex-col items-center px-10 pb-[52px] pt-[clamp(3rem,34dvh,22rem)] text-center">
          <img src={registrationConfirmedIcon} alt="" />
          <div className="mt-[clamp(1.5rem,9dvh,5.75rem)] px-2">
            <p className="text-body-sm font-semibold text-primary-500">Felicitaciones</p>
            <h2 id="enrollment-modal-title" className="mt-3 text-3xl font-bold">{successTitle}</h2>
            <p className="mt-3 text-[#b6b5b7]">Tu pareja figura entre las inscripciones confirmadas.</p>
          </div>
          <button type="button" onClick={flow.close} className="mt-auto h-10 w-full rounded-lg bg-primary-500 text-body-sm font-medium text-dark-900">Cerrar</button>
        </div>
      ) : (
        <>
          <header className="flex h-14 items-center justify-between border-b border-divider pl-4 pr-2">
            <h2 id="enrollment-modal-title" className="text-body-sm font-semibold">{flow.outcome ? successTitle : title}</h2>
            <button type="button" aria-label="Cerrar" disabled={flow.submitting} onClick={flow.close} className="grid h-9 w-9 place-items-center rounded-lg">
              <X size={20} />
            </button>
          </header>
          <div className="flex flex-col gap-8 px-6 py-7">
            {flow.outcome?.type === 'waitlist' && (
              <>
                <RegistrationNotice tone="info" title="Pareja en lista de espera" detail="El organizador recibió tu inscripción. Tu pareja está en lista de espera, todavía no está confirmada." />
                <p className="font-semibold">{flow.outcome.entry.players.map(player => player.name).join(' / ')}</p>
              </>
            )}
            {flow.outcome?.type === 'cancelled' && <p className="text-body-sm">{flow.cancellationDetail}</p>}
            {!flow.outcome && flow.error && <RegistrationNotice tone="error" title={flow.error.title} detail={flow.error.detail} />}
            {!flow.outcome && mode === 'create' && waitlist && !flow.error && (
              <RegistrationNotice tone="warning" title="Cupo completo" detail="Si confirmás, tu pareja quedará en lista de espera." />
            )}
            {!flow.outcome && mode === 'cancel' && (
              <p className="text-body-sm">¿Querés cancelar la inscripción de {registration?.players.map(player => player.name).join(' / ')}?</p>
            )}
            {!flow.outcome && mode !== 'cancel' && !profile.data && (
              profile.isError
                ? <button type="button" onClick={() => void profile.refetch()} className="text-left text-body-sm underline">No pudimos cargar tu perfil. Reintentar</button>
                : <p role="status" className="text-body-sm">Cargando tu perfil…</p>
            )}
            {!flow.outcome && mode !== 'cancel' && profile.data && (
              <>
                <div className="grid gap-4">
                  <StepHeading step={1} label="Jugador 1" />
                  <SelectedPlayerCard player={profile.data} clearable={false} />
                </div>
                <div className="grid gap-4">
                  <StepHeading step={2} label="Jugador 2" />
                  {partner
                    ? <SelectedPlayerCard player={partner} clearable={!locked} onClear={() => { setPartner(null); flow.setError(undefined) }} />
                    : <PartnerPicker scope={scope} playerId={profile.data.id} previousPartnerId={previousPartner?.id} onSelect={setPartner} />}
                </div>
              </>
            )}
            {flow.error?.planLimit && <p className="text-caption text-dark-700">No se confirmó la inscripción. No se agregó la pareja a lista de espera.</p>}
            {flow.outcome || flow.error?.planLimit ? (
              <button type="button" onClick={flow.close} className="h-12 rounded-lg bg-primary-500 text-body-sm font-medium">Entendido</button>
            ) : (
              <div className="flex gap-3 border-t border-divider pt-4">
                <button type="button" disabled={flow.submitting} onClick={flow.close} className="h-10 flex-1 rounded-lg bg-[#e7e7e8] text-body-sm font-medium text-dark-700">{keepLabel}</button>
                <button
                  type="button" disabled={!canSubmit || flow.submitting} aria-busy={flow.submitting}
                  aria-label={flow.submitting ? 'Actualizando inscripción…' : undefined}
                  onClick={() => void flow.submit(mode, profile.data?.id, partner?.id, registration?.id)}
                  className={cn('flex h-10 flex-1 items-center justify-center rounded-lg text-body-sm font-medium',
                    canSubmit ? 'bg-primary-500' : 'bg-[#eef0c1] text-dark-700')}
                >
                  <ButtonLoadingContent loading={flow.submitting}>{submitLabel}</ButtonLoadingContent>
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </dialog>
  )
}
