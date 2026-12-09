import { CircleX } from 'lucide-react'
import { accessError } from '../api/events.api'
import { registrationAccessDenied, type useDivisionEntries } from '../api/registration.api'
import { divisionState, registrationWindow } from '../registration-state'
import type { PlayerEventCategory, PlayerEventDetail } from '../types'
import { RegistrationList } from './RegistrationList'
import { RegistrationNotice } from './RegistrationNotice'

type Props = {
  event: PlayerEventDetail
  category: PlayerEventCategory
  entries: ReturnType<typeof useDivisionEntries>
  detailError: unknown
  onRetry: () => void
}

export function CategoryRegistrationPanel({ event, category, entries, detailError, onRetry }: Props) {
  if (registrationAccessDenied(entries.error)) {
    return <p role="alert" className="text-body-sm">{accessError(entries.error) ?? 'No se pudieron consultar las inscripciones de esta categoría.'}</p>
  }

  const state = divisionState(event, category, entries.data)
  const confirmed = entries.data?.filter(entry => entry.status === 'CONFIRMED') ?? []
  const waitlist = entries.data?.filter(entry => entry.status === 'WAITLIST') ?? []
  waitlist.sort((a, b) => (a.waitlistPosition ?? Infinity) - (b.waitlistPosition ?? Infinity))
  const canManage = category.canManageRegistration === true && registrationWindow(event, category)
  const showSections = state.kind === 'waitlist' || waitlist.length > 0

  return (
    <section aria-label="Inscripciones" className="grid gap-2">
      {(entries.isError || Boolean(detailError)) && (
        <div className="grid gap-1">
          <RegistrationNotice tone="error" title="No pudimos actualizar las inscripciones" detail="Intentá volver a consultar." />
          <button type="button" className="justify-self-start p-2 text-body-sm underline" onClick={onRetry}>Reintentar</button>
        </div>
      )}
      {state.kind === 'closed' && <RegistrationNotice tone="closed" title="Inscripción cerrada" detail="Las inscripciones están cerradas para esta categoría." />}
      {state.kind === 'full' && <RegistrationNotice tone="warning" title="Cupo completo" detail={state.summary} />}
      {state.kind === 'waitlist' && <RegistrationNotice tone="info" title="Lista de espera" detail="Cupo completo. Las nuevas inscripciones ingresan a lista de espera." />}
      {entries.isPending && <p role="status" className="p-4 text-body-sm">Cargando inscripciones…</p>}
      {entries.data && !entries.data.length && (
        <div className="grid justify-items-center gap-1 rounded-2xl border border-divider bg-surface px-2 py-1 text-center">
          <CircleX size={20} aria-hidden className="text-dark-700" />
          <p className="text-body-sm font-medium text-dark-700">Esperando a los jugadores</p>
          <p className="text-caption text-[#605e64]">Aún no hay parejas inscriptas en el torneo.</p>
        </div>
      )}
      {confirmed.length > 0 && (
        <>
          {showSections && <h2 className="text-body-sm font-semibold">Confirmadas</h2>}
          <RegistrationList registrations={confirmed} canManage={canManage} />
        </>
      )}
      {waitlist.length > 0 && (
        <>
          <h2 className="text-body-sm font-semibold">Lista de espera</h2>
          <RegistrationList registrations={waitlist} canManage={canManage} />
        </>
      )}
    </section>
  )
}
