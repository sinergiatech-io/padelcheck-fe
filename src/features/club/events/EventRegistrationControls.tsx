import { tournamentPath, tournamentUrl } from '@/features/public-tournaments/api'
import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { ArrowBackIcon } from '@/components/icons/NavigationIcons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import modalClose from '@/assets/club-events/modal-close.svg'
import { primary, secondary } from './EventShell'
import { Banner } from './division-ui'
import type { ClubEventDetail } from './event-model'
import { canEditEvent } from './event-model'
import { registrationLocal, type useRegistrationActions, useRegistrationWindow } from './registration-window'

export function EventRegistrationControls({ actions, event, blocked, edit, requestCancel }: { actions: ReturnType<typeof useRegistrationActions>; event: ClubEventDetail; blocked: boolean; edit: () => void; requestCancel: () => void }) {
  const [operation, setOperation] = useState<'open' | 'publish' | null>(null)
  function publish() { setOperation('publish'); void actions.apply('publish') }
  function openRegistration() { setOperation('open'); void actions.apply('open') }
  const [clipboard, setClipboard] = useState<'copied' | 'failed' | null>(null)
  const editable = canEditEvent(event.status)
  const visible = event.status !== 'DRAFT' && event.status !== 'CANCELLED'
  const disabled = blocked || actions.busy
  const [dialog, setDialog] = useState<'window' | 'close' | 'unpublish' | null>(null)
  const open = event.status === 'INSCRIPTION_OPEN'
  const deadline = registrationLocal(event.registrationCloseAt).replace('T', ' ')
  function show(next: typeof dialog) {
    actions.clearError()
    setDialog(next)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(tournamentUrl(event.id))
      setClipboard('copied')
    } catch {
      setClipboard('failed')
    }
  }

  return <>
    {event.status === 'PUBLISHED' && <div className="md:hidden"><Banner tone="success" title="Tu torneo ya es público">
      Los cambios guardados se ven en la página pública.
    </Banner></div>}
    {event.status === 'DRAFT' && <Button className={primary + ' md:hidden'} disabled={blocked || (actions.busy && operation !== 'publish') || event.divisionCount === 0}
      loading={actions.busy && operation === 'publish'} loadingLabel="Publicando" onClick={publish}>Publicar</Button>}
    {(open || editable) && <section aria-label="Ventana de inscripción" className="flex flex-col gap-2">
      {open ? <Button asChild className={primary}><a href="#event-categories">Gestionar inscripciones</a></Button> :
        <Button variant={event.status === 'DRAFT' ? 'secondary' : 'primary'} className={event.status === 'DRAFT' ? secondary : primary} loading={actions.busy && !dialog && operation === 'open'} loadingLabel="Abriendo inscripción" disabled={blocked || (actions.busy && operation !== 'open') || event.divisionCount === 0}
          onClick={openRegistration}>Abrir inscripción</Button>}
      {!open && event.divisionCount === 0 && <p className="text-xs text-[#605e64]">Agregá al menos una categoría para abrir.</p>}
      {open && <Button variant="secondary" className={secondary} disabled={disabled} onClick={() => show('close')}>Cerrar inscripción</Button>}
      <Button variant="secondary" className={secondary} disabled={disabled} onClick={() => show('window')}>
        {event.registrationOpenAt ? 'Editar ventana' : 'Configurar ventana'}
      </Button>
      {open && event.registrationCloseMode === 'AUTOMATIC' && deadline &&
        <p className="text-xs text-[#605e64]">Cierre automático el {deadline} (hora argentina).</p>}
    </section>}
    {visible && <div className="grid gap-4 md:hidden">
      <Button variant="secondary" className={secondary} disabled={disabled} onClick={() => void copy()}>Copiar enlace</Button>
      {disabled ? <Button variant="ghost" disabled>Ver página pública</Button> :
        <Button variant="ghost" asChild><Link to={tournamentPath(event.id)}>Ver página pública</Link></Button>}
      {event.status === 'PUBLISHED' && <Button variant="ghost" disabled={disabled} onClick={() => show('unpublish')}>Volver a borrador</Button>}
      {clipboard && <p role="status" className="text-sm">{clipboard === 'copied' ? 'Enlace copiado' : 'No pudimos copiar el enlace. Volvé a intentar.'}</p>}
      {clipboard === 'failed' && <input aria-label="Enlace público del torneo" readOnly value={tournamentUrl(event.id)} onFocus={event => event.target.select()} />}
    </div>}
    {editable && <div className="flex gap-2 md:hidden">
      <Button variant="secondary" className={secondary + ' flex-1'} disabled={disabled} onClick={edit}>Editar evento</Button>
      {event.status === 'DRAFT' && <Button variant="destructive" className="h-12 flex-1 rounded-lg bg-[#fdecec] text-[#b51e15]" disabled={disabled} onClick={requestCancel}>Cancelar evento</Button>}
    </div>}
    {!dialog && actions.error && <Banner tone="error" title={actions.error} />}
    {dialog && <RegistrationDialog event={event} kind={dialog} actions={actions} close={() => show(null)} />}
  </>
}

function RegistrationDialog({ event, kind, actions, close }: {
  event: ClubEventDetail; kind: 'window' | 'close' | 'unpublish'; actions: ReturnType<typeof useRegistrationActions>; close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const editing = kind === 'window'
  const unpublish = kind === 'unpublish'
  const form = useRegistrationWindow(event)
  useEffect(() => { ref.current?.showModal() }, [])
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
      {unpublish ? <header className="flex min-h-14 items-center gap-2 bg-[#120f18] px-4 text-white">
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
        </> : unpublish ? <Banner tone="warning" title="El torneo dejará de ser público">
          Saldrá de los listados y su enlace dejará de mostrarlo. Podrás publicarlo de nuevo.
        </Banner> : <p className="text-sm">Las parejas se conservan. Podés gestionarlas hasta generar zonas.</p>}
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
