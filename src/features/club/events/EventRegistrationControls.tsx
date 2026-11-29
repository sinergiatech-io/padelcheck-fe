import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import modalClose from '@/assets/club-events/modal-close.svg'
import { primary, secondary } from './EventShell'
import { Banner } from './division-ui'
import type { ClubEventDetail } from './event-model'
import { registrationLocal, useRegistrationActions, useRegistrationWindow } from './registration-window'

export function EventRegistrationControls({ clubId, event }: { clubId: string; event: ClubEventDetail }) {
  const actions = useRegistrationActions(clubId, event.id)
  const [dialog, setDialog] = useState<'window' | 'close' | null>(null)
  const open = event.status === 'INSCRIPTION_OPEN'
  const deadline = registrationLocal(event.registrationCloseAt).replace('T', ' ')
  function show(next: typeof dialog) {
    actions.clearError()
    setDialog(next)
  }

  return <>
    {(open || event.status === 'DRAFT') && <section aria-label="Ventana de inscripción" className="flex flex-col gap-2">
      {open ? <Button asChild className={primary}><a href="#event-categories">Gestionar inscripciones</a></Button> :
        <Button className={primary} loading={actions.busy && !dialog} loadingLabel="Abriendo inscripción" disabled={event.divisionCount === 0}
          onClick={() => void actions.apply('open')}>Abrir inscripción</Button>}
      {!open && event.divisionCount === 0 && <p className="text-xs text-[#605e64]">Agregá al menos una categoría para abrir.</p>}
      {open && <Button variant="secondary" className={secondary} disabled={actions.busy} onClick={() => show('close')}>Cerrar inscripción</Button>}
      <Button variant="secondary" className={secondary} disabled={actions.busy} onClick={() => show('window')}>
        {event.registrationOpenAt ? 'Editar ventana' : 'Configurar ventana'}
      </Button>
      {open && event.registrationCloseMode === 'AUTOMATIC' && deadline &&
        <p className="text-xs text-[#605e64]">Cierre automático el {deadline} (hora argentina).</p>}
    </section>}
    {!dialog && actions.error && <Banner tone="error" title={actions.error} />}
    {dialog && <RegistrationDialog event={event} editing={dialog === 'window'} actions={actions} close={() => show(null)} />}
  </>
}

function RegistrationDialog({ event, editing, actions, close }: {
  event: ClubEventDetail; editing: boolean; actions: ReturnType<typeof useRegistrationActions>; close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const form = useRegistrationWindow(event)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} aria-labelledby="registration-dialog-title"
    onCancel={e => { e.preventDefault(); if (!actions.busy) close() }}
    className="max-h-[calc(100dvh-24px)] w-[calc(100%-28px)] max-w-[374px] overflow-auto rounded-2xl bg-white p-0 text-[#120f18] backdrop:bg-black/40">
    <form onSubmit={async e => {
      e.preventDefault()
      const change = editing ? form.window : 'close'
      if (change && await actions.apply(change)) close()
    }}>
      <header className="flex min-h-16 items-center justify-between border-b border-[#e7e7e8] px-4 py-3">
        <h2 id="registration-dialog-title" className="text-base font-semibold">{editing ? 'Ventana de inscripción' : '¿Cerrar la inscripción?'}</h2>
        <button type="button" className="grid size-10 place-items-center" aria-label="Cerrar" disabled={actions.busy} onClick={close}>
          <img src={modalClose} alt="" />
        </button>
      </header>
      <div className="flex flex-col gap-4 p-4">
        {editing ? <>
          <p className="text-xs text-[#605e64]">Fechas y horarios de Argentina.</p>
          <label className="grid gap-1.5 text-xs text-[#605e64]">Inicio
            <Input className="h-11 rounded-lg border-[#b6b5b7] text-sm shadow-none" type="datetime-local" required value={form.start}
              disabled={actions.busy} onChange={e => form.setStart(e.target.value)} />
          </label>
          <label className="grid gap-1.5 text-xs text-[#605e64]">Cierre
            <Input className="h-11 rounded-lg border-[#b6b5b7] text-sm shadow-none" type="datetime-local" required value={form.end}
              disabled={actions.busy} onChange={e => form.setEnd(e.target.value)} />
          </label>
          <label className="grid gap-1.5 text-xs text-[#605e64]">Precio por pareja (ARS)
            <Input className="h-11 rounded-lg border-[#b6b5b7] text-sm shadow-none" inputMode="decimal" required value={form.fee}
              disabled={actions.busy} onChange={e => form.setFee(e.target.value)} />
          </label>
          <label className="grid gap-1.5 text-xs text-[#605e64]">Modo de cierre
            <select className="h-11 rounded-lg border border-[#b6b5b7] px-3 text-sm" value={form.mode} disabled={actions.busy}
              onChange={e => form.setMode(e.target.value === 'AUTOMATIC' ? 'AUTOMATIC' : 'MANUAL')}>
              <option value="MANUAL">Manual</option><option value="AUTOMATIC">Por fecha</option>
            </select>
          </label>
          {form.mode === 'AUTOMATIC' && <p className="text-xs text-[#605e64]">Al llegar la fecha, la inscripción se cierra automáticamente.</p>}
        </> : <p className="text-sm">Las parejas se conservan. Podés gestionarlas hasta generar zonas.</p>}
        {actions.error && <Banner tone="error" title={actions.error} />}
        <div className="flex gap-3">
          <Button className="h-11 flex-1 rounded-lg border-0 bg-[#e7e7e8] text-[#3e3d45]" type="button"
            variant="secondary" disabled={actions.busy} onClick={close}>Cancelar</Button>
          <Button className="h-11 flex-1 rounded-lg" type="submit" disabled={editing && !form.window} loading={actions.busy}
            loadingLabel={editing ? 'Guardando' : 'Cerrando inscripción'}>{editing ? 'Guardar' : 'Cerrar inscripción'}</Button>
        </div>
      </div>
    </form>
  </dialog>
}
