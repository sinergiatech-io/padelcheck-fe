import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { tournamentPath, tournamentUrl } from '@/features/public-tournaments/api'
import { actionBlock, actionsByStatus, hubActions, type HubAction } from './event-hub-actions'
import { RegistrationDialog } from './EventRegistrationControls'
import { registrationDeadline, type useRegistrationActions } from './registration-window'
import type { ClubEventDetail } from './event-model'
import { openModalDialog } from '@/lib/modal-dialog'

const icons = import.meta.glob<string>('/src/assets/club-events/hub-action-*.svg', {
  eager: true, query: '?url', import: 'default',
})

const windowErrors = new Set([
  'EVENT_REGISTRATION_WINDOW_MISSING', 'EVENT_REGISTRATION_WINDOW_NOT_STARTED', 'EVENT_REGISTRATION_WINDOW_EXPIRED',
])

type Props = {
  event: ClubEventDetail
  actions: ReturnType<typeof useRegistrationActions>
  categoryCount: number | undefined
  inactive: boolean
  open: boolean
  close: () => void
  edit: () => void
  cancel: () => void
  generate: () => void
}

export function MobileEventActions({ event, actions, categoryCount, inactive, open, close, edit, cancel, generate }: Props) {
  const navigate = useNavigate()
  const sheet = useRef<HTMLDialogElement>(null)
  const [dialog, setDialog] = useState<'window' | 'close' | 'unpublish' | null>(null)
  const [operation, setOperation] = useState<HubAction | null>(null)
  const [clipboard, setClipboard] = useState<'copied' | 'failed' | null>(null)

  useEffect(() => {
    const element = sheet.current
    if (open) openModalDialog(element)
    const desktop = window.matchMedia('(min-width: 768px)')
    function onResize() {
      if (desktop.matches) close()
    }
    desktop.addEventListener('change', onResize)
    return () => desktop.removeEventListener('change', onResize)
  }, [open, close])

  function show(kind: typeof dialog) {
    actions.clearError()
    close()
    setDialog(kind)
  }

  async function run(action: HubAction) {
    if (actions.busy || actionBlock(action, categoryCount, inactive)) return
    if (action === 'open' || action === 'publish') {
      const now = Date.now()
      if (action === 'open' && (!event.registrationOpenAt || !event.registrationCloseAt
        || now < Date.parse(event.registrationOpenAt) || now >= Date.parse(event.registrationCloseAt))) {
        show('window')
        return
      }
      setOperation(action)
      if (await actions.apply(action, code => {
        if (action === 'open' && code && windowErrors.has(code)) {
          close()
          setDialog('window')
        }
      })) { close(); setOperation(null) }
      return
    }
    if (action === 'window' || action === 'close' || action === 'unpublish') {
      show(action)
      return
    }
    close()
    if (action === 'copy') {
      try {
        await navigator.clipboard.writeText(tournamentUrl(event.id))
        setClipboard('copied')
      } catch {
        setClipboard('failed')
      }
    } else if (action === 'public') navigate(tournamentPath(event.id))
    else if (action === 'edit') edit()
    else if (action === 'cancel') cancel()
    else if (action === 'generate') generate()
    else requestAnimationFrame(() => {
      const categories = document.getElementById('event-categories')
      categories?.focus({ preventScroll: true })
      categories?.scrollIntoView({ block: 'start' })
    })
  }

  return <>
    {open && <dialog ref={sheet} aria-labelledby="mobile-event-actions"
      onCancel={event => { event.preventDefault(); if (!actions.busy) close() }}
      onClick={event => { if (event.target === event.currentTarget && !actions.busy) close() }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none rounded-t-[20px] bg-[#fefefe] p-0 text-[#120f18] shadow-2xl backdrop:bg-[#120f18]/40 md:hidden">
      <div className="px-5 pb-[max(28px,env(safe-area-inset-bottom))] pt-2">
        <div aria-hidden className="mx-auto mb-4 h-1 w-9 rounded bg-[#c4c3c7]" />
        <h2 id="mobile-event-actions" className="mb-2 text-lg font-semibold leading-7">Acciones del evento</h2>
        {actionsByStatus[event.status].map(action => {
          const [actionLabel, description] = hubActions[action]
          const label = action === 'window' && event.status !== 'INSCRIPTION_OPEN'
            ? event.registrationOpenAt && event.registrationCloseAt ? 'Editar ventana' : 'Configurar ventana'
            : actionLabel
          const blocked = actionBlock(action, categoryCount, inactive)
          const busy = actions.busy && operation === action
          const deadline = registrationDeadline(event.registrationCloseAt)
          return <div key={action} className={action === 'cancel' ? 'mt-2 border-t border-[#e7e7e8] pt-2' : undefined}>
            <Button type="button" variant="ghost" loading={busy} loadingLabel={label + ' en curso'}
              disabled={Boolean(blocked) || actions.busy} onClick={() => void run(action)}
              className="flex h-auto min-h-[62px] w-full justify-start gap-4 whitespace-normal rounded-lg p-0 text-left enabled:hover:bg-[#f6f6f6]">
              <>
                <span className="grid size-6 shrink-0 place-items-center"><img src={icons['/src/assets/club-events/hub-action-' + action + '.svg']} alt="" /></span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className={'text-sm font-semibold ' + (blocked ? 'text-[#605e64]' : action === 'cancel' ? 'text-[#b42318]' : '')}>{label}</span>
                  <span className="text-xs leading-4 text-[#605e64]">{blocked || (action === 'window' && deadline && 'Cierra el ' + deadline) || description}</span>
                </span>
              </>
            </Button>
            {operation === action && !busy && actions.error && <p role="alert" className="pb-2 pl-10 text-xs text-[#b42318]">{actions.error}</p>}
          </div>
        })}
      </div>
    </dialog>}
    {dialog && <RegistrationDialog event={event} kind={dialog} actions={actions} close={() => { actions.clearError(); setDialog(null) }} />}
    {clipboard && <p role="status" className="text-sm md:hidden">{clipboard === 'copied' ? 'Enlace copiado' : 'No pudimos copiar el enlace. Volvé a intentar.'}</p>}
    {clipboard === 'failed' && <input className="md:hidden" aria-label="Enlace público del torneo" readOnly
      value={tournamentUrl(event.id)} onFocus={event => event.target.select()} />}
  </>
}
