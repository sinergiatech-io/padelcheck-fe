import { useRef } from 'react'
import { ArrowBackIcon } from '@/components/icons/NavigationIcons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EventDateField } from './EventDateField'
import modalClose from '@/assets/club-events/modal-close.svg'
import { Banner } from './division-ui'
import type { ClubEventDetail } from './event-model'
import { registrationDeadline, type useRegistrationActions, useRegistrationWindow } from './registration-window'
import { useModalDialog } from '@/lib/modal-dialog'
import { NativeSelect } from '@/components/ui/native-select'

export function RegistrationDialog({ event, kind, actions, close }: {
  event: ClubEventDetail; kind: 'window' | 'close' | 'unpublish'; actions: ReturnType<typeof useRegistrationActions>; close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const editing = kind === 'window'
  const unpublish = kind === 'unpublish'
  const form = useRegistrationWindow(event)
  useModalDialog(ref)
  return <dialog ref={ref} aria-labelledby="registration-dialog-title"
    onCancel={e => { e.preventDefault(); if (!actions.busy) close() }}
    className={unpublish
      ? 'fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-auto bg-[#f6f6f6] p-0 text-[#120f18]'
      : 'max-h-[calc(100dvh-24px)] w-[calc(100%-28px)] max-w-[374px] overflow-auto rounded-2xl bg-white p-0 text-[#120f18] backdrop:bg-black/40'}>
    <form onSubmit={async e => {
      e.preventDefault()
      const change = editing ? form.window : kind
      if (change && await actions.apply(change)) close()
    }}>
      {unpublish ? <header className="flex h-14 items-center gap-2 bg-[#120f18] px-4 text-white">
        <button type="button" className="size-11 text-xl" aria-label="Volver" disabled={actions.busy} onClick={close}><ArrowBackIcon /></button>
        <strong className="text-xl">{event.name}</strong>
      </header> : <header className="flex min-h-16 items-center justify-between border-b border-[#e7e7e8] px-4 py-3">
        <h2 id="registration-dialog-title" className="text-base font-semibold">{editing ? 'Ventana de inscripción' : '¿Cerrar la inscripción?'}</h2>
        <button type="button" className="grid size-10 place-items-center" aria-label="Cerrar" disabled={actions.busy} onClick={close}>
          <img src={modalClose} alt="" />
        </button>
      </header>}
      <div className={unpublish ? "mx-auto flex max-w-xl flex-col gap-4 p-4" : "flex flex-col gap-4 p-4"}>
        {unpublish && <h2 id="registration-dialog-title" className="text-2xl font-semibold">¿Volver a borrador?</h2>}
        {editing ? <RegistrationWindowFields form={form} disabled={actions.busy} /> : unpublish ? <Banner tone="warning" title="El torneo dejará de ser público">
          Saldrá de los listados y su enlace dejará de mostrarlo. Podrás publicarlo de nuevo.
        </Banner> : <p className="text-sm">Las parejas ya no podrán inscribirse. {event.registrationCloseMode === 'AUTOMATIC' && event.registrationCloseAt
          ? 'Si no la cerrás ahora, la inscripción cierra el ' + registrationDeadline(event.registrationCloseAt) + '.'
          : 'Podés gestionar las parejas inscriptas hasta generar zonas y cruces.'}</p>}
        {actions.error && <Banner tone="error" title={actions.error} />}
        <div className={unpublish ? "flex flex-col-reverse gap-4" : "flex gap-3"}>
          <Button className={unpublish ? "h-12 rounded-lg bg-transparent" : "h-11 flex-1 rounded-lg border-0 bg-[#e7e7e8] text-[#3e3d45]"} type="button"
            variant="secondary" disabled={actions.busy} onClick={close}>Cancelar</Button>
          <Button className={unpublish ? "h-12 rounded-lg" : "h-11 flex-1 rounded-lg"} type="submit" disabled={editing && !form.window} loading={actions.busy}
            loadingLabel={editing ? 'Guardando' : unpublish ? 'Volviendo a borrador' : 'Cerrando inscripción'}>{editing ? 'Guardar' : unpublish ? 'Volver a borrador' : 'Cerrar inscripción'}</Button>
        </div>
      </div>
    </form>
  </dialog>
}

export function RegistrationWindowFields({ form, disabled = false, optional = false }: {
  form: ReturnType<typeof useRegistrationWindow>; disabled?: boolean; optional?: boolean
}) {
  return <>
    <p className="text-xs text-[#605e64]">Fechas y horarios de Argentina.</p>
    <EventDateField className="mt-1.5 h-11 rounded-lg border-[#b6b5b7] text-sm shadow-none"
      labelClassName="text-xs text-[#605e64]" label="Inicio" type="datetime-local" required={!optional}
      value={form.start} disabled={disabled} onValueChange={form.setStart} />
    <EventDateField className="mt-1.5 h-11 rounded-lg border-[#b6b5b7] text-sm shadow-none"
      labelClassName="text-xs text-[#605e64]" label="Cierre" type="datetime-local" required={!optional || form.mode === 'AUTOMATIC'}
      value={form.end} disabled={disabled} onValueChange={form.setEnd} />
    <label className="grid gap-1.5 text-xs text-[#605e64]">Precio por persona (ARS)
      <Input className="h-11 rounded-lg border-[#b6b5b7] text-sm shadow-none" inputMode="decimal" required={!optional} value={form.fee}
        disabled={disabled} onChange={e => form.setFee(e.target.value)} />
    </label>
    <label className="grid gap-1.5 text-xs text-[#605e64]">Modo de cierre
      <NativeSelect className="h-11 rounded-lg border border-[#b6b5b7] px-3 text-sm" value={form.mode} disabled={disabled}
        onChange={e => form.setMode(e.target.value === 'AUTOMATIC' ? 'AUTOMATIC' : 'MANUAL')}>
        <option value="MANUAL">Manual</option><option value="AUTOMATIC">Por fecha</option>
      </NativeSelect>
    </label>
    {form.mode === 'AUTOMATIC' && <p className="text-xs text-[#605e64]">Al llegar la fecha, la inscripción se cierra automáticamente.</p>}
  </>
}
