import { useId, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import selectedIcon from '@/assets/club-events/fixture-selected.svg'
import unselectedIcon from '@/assets/club-events/fixture-unselected.svg'
import warningIcon from '@/assets/club-events/fixture-warning.svg'
import invalidIcon from '@/assets/club-events/fixture-invalid.svg'
import closedIcon from '@/assets/club-events/fixture-closed.svg'
import { actionLabel, invalidScore, pairLabel, showsTiebreak, windowClosed, type MatchOperation, type MatchWrite, type ThirdSetMode } from './match-fixture'
import type { ClubEventDetail } from './event-model'
import { useMatchEditor } from './use-match-editor'
import { useModalDialog } from '@/lib/modal-dialog'
import { NativeSelect } from '@/components/ui/native-select'

const gameDigit = /^[0-9]$/

const selectClass = 'h-[42px] w-full rounded-lg border border-[#d5d5d5] bg-white px-2.5 text-[#120f18]'

// iPhone Safari calculates focus zoom from the input font size.
const scoreInputClass = 'h-[42px] w-9 rounded-xl border-[#e0e0e0] p-0 text-center shadow-none text-[16px]'

export function MatchDialog({ clubId, event, operation, mode, busy, error, save, close }: {
  clubId: string; event: ClubEventDetail; operation: MatchOperation; mode: ThirdSetMode
  busy: boolean; error: string | null; save: (write: MatchWrite) => Promise<void>; close: () => void
}) {
  const element = useRef<HTMLDialogElement>(null)
  const scoreInputs = useRef<Array<HTMLInputElement | null>>([])
  const title = useId()
  useModalDialog(element)
  const editor = useMatchEditor({ clubId, event, operation, mode, busy, error, save })
  const { kind, match } = operation
  const scheduling = kind === 'schedule'
  const warning = kind === 'result' && match.status === 'UNSCHEDULED'
  const label = kind === 'result' && !match.result ? 'Cargar resultados'
    : kind === 'schedule' && match.status === 'SCHEDULED' ? 'Reprogramar partido' : actionLabel(kind, match)
  const submitLabel = kind === 'walkover' ? 'Confirmar' : warning ? 'Cargar resultado'
    : scheduling && match.status === 'UNSCHEDULED' ? 'Asignar' : 'Guardar'
  return <dialog ref={element} aria-labelledby={title} aria-busy={busy}
    onCancel={event => { event.preventDefault(); if (!busy) close() }}
    className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[335px] rounded-2xl bg-white p-0 text-[#120f18] shadow-lg backdrop:bg-black/45">
    <form className="space-y-4 p-5" onSubmit={event => { event.preventDefault(); editor.submit() }}>
      <h2 id={title} className="font-semibold">{label}</h2>
      {warning && !editor.message && <DialogNotice tone="warning" title="Este partido no tiene horario."
        detail="Podés cargar el resultado igual." />}
      {editor.message && <DialogNotice tone={editor.closed ? 'closed' : 'error'}
        title={editor.message === windowClosed ? 'Pasaron más de 24 horas.' : editor.message === invalidScore ? 'Revisá los sets.' : editor.message}
        detail={editor.message === windowClosed ? 'Este resultado ya no se puede corregir.'
          : editor.message === invalidScore ? 'El partido es al mejor de 3 y el marcador debe coincidir con la pareja ganadora.' : undefined} />}
      {scheduling ? <fieldset disabled={busy} className="space-y-2 text-sm text-[#687284]">
        <label className="block">Fecha<Input type="date" value={editor.when.date} onChange={e => editor.setWhen({ ...editor.when, date: e.target.value })} className={selectClass} required /></label>
        <label className="block">Hora<Input type="time" value={editor.when.time} onChange={e => editor.setWhen({ ...editor.when, time: e.target.value })} className={selectClass} required /></label>
        <label className="block">Sede<NativeSelect value={editor.venueId} onChange={e => editor.setVenue(e.target.value)} className={selectClass}
          disabled={!editor.venues.length || editor.infrastructure.isError} required>
          <option value="">Elegí una sede</option>{editor.venues.map(venue => <option value={venue.id} key={venue.id}>{venue.name}</option>)}
        </NativeSelect></label>
        <label className="block">Cancha<NativeSelect value={editor.courtId} onChange={e => editor.setCourt(e.target.value)} className={selectClass}
          disabled={!editor.courts.length || editor.infrastructure.isError} required>
          <option value="">Elegí una cancha</option>{editor.courts.map(court => <option value={court.id} key={court.id}>{court.name}</option>)}
        </NativeSelect></label>
        {editor.infrastructure.isPending && <p role="status">Cargando sedes y canchas…</p>}
        {editor.infrastructure.isError && <p role="alert">No pudimos cargar las canchas. <button type="button" className="underline" onClick={() => void editor.infrastructure.refetch()}>Reintentar</button></p>}
        {editor.infrastructure.isSuccess && !editor.venues.length && <p>No hay canchas activas asignadas al evento.</p>}
      </fieldset> : <>
        <fieldset disabled={busy || editor.readOnly} className="space-y-1.5 text-sm">
          <legend className="mb-2 font-medium text-[#7a7d24]">{editor.walkover ? '¿Qué pareja no se presentó?' : 'Pareja ganadora'}</legend>
          {editor.pairs.map(pair => <label key={pair.id} className="relative flex min-h-6 items-center gap-3 rounded focus-within:ring-2 focus-within:ring-[#7a7d24]">
            <input type="radio" className="absolute inset-0 z-10 m-0 size-full cursor-pointer opacity-0"
              name={title} value={pair.id} checked={editor.selected === pair.id} onChange={() => editor.select(pair.id)} />
            <img src={editor.selected === pair.id ? selectedIcon : unselectedIcon} alt="" />
            {pairLabel(pair)}
          </label>)}
        </fieldset>
        {editor.walkover ? <p className="text-sm text-[#687284]">La otra pareja gana el partido.</p>
          : <fieldset disabled={busy || editor.readOnly} className="space-y-4 py-1">
            <legend className="sr-only">Marcador</legend>
            {editor.scores.map((score, index) => {
              const superTiebreak = index === 2 && mode === 'SUPER_TIEBREAK'
              const label = superTiebreak ? 'Super tie-break' : 'Set ' + (index + 1)
              return <div key={index} className="flex min-h-12 items-start gap-2 text-sm">
                <div className="w-[66px] shrink-0 self-center font-semibold">{label}
                  {index === 2 && <span className="block text-xs font-normal text-[#687284]">(si aplica)</span>}
                </div>
                <div className="flex items-center gap-1.5">
                  {(['home', 'away'] as const).map((side, position) => {
                    const field = index * 2 + position
                    return <div key={side} className="flex items-center gap-1.5">
                      {position > 0 && <span aria-hidden>–</span>}
                      <Input aria-label={label + ', pareja ' + (position + 1)} inputMode="numeric"
                        pattern={superTiebreak ? '[0-9]*' : '[0-9]'} maxLength={superTiebreak ? undefined : 1}
                        ref={input => { scoreInputs.current[field] = input }}
                        className={scoreInputClass}
                        value={score[side]}
                        onFocus={event => { if (!superTiebreak) event.currentTarget.select() }}
                        onPaste={event => {
                          if (!superTiebreak && !gameDigit.test(event.clipboardData.getData('text'))) event.preventDefault()
                        }}
                        onChange={event => {
                          const { value } = event.currentTarget
                          if (!superTiebreak && value !== '' && !gameDigit.test(value)) return
                          editor.editScore(index, side, value)
                          // Keep the focus change in the input event for mobile keyboards.
                          if (!superTiebreak && value !== '') scoreInputs.current[field + 1]?.focus()
                        }} />
                    </div>
                  })}
                </div>
                {!superTiebreak && showsTiebreak(score) && <div className="ml-auto">
                  <div className="flex items-center gap-1.5">
                    {(['homeTiebreak', 'awayTiebreak'] as const).map((side, position) => <div key={side} className="flex items-center gap-1.5">
                      {position > 0 && <span aria-hidden>–</span>}
                      <Input aria-label={label + ', tie-break pareja ' + (position + 1)} inputMode="numeric" pattern="[0-9]*"
                        className={scoreInputClass}
                        value={score[side]} onChange={e => editor.editScore(index, side, e.target.value)} />
                    </div>)}
                  </div>
                  <p className="mt-0.5 text-center text-xs text-[#687284]">Tie break</p>
                </div>}
              </div>
            })}
          </fieldset>}
      </>}
      <div className="flex gap-3 pt-2">
        {editor.readOnly ? <Button type="button" className="h-[42px] w-full rounded-lg" onClick={close}>Cerrar</Button> : <>
          <Button type="button" variant="secondary"
            className={'h-[42px] flex-1 rounded-xl ' + (scheduling || editor.walkover || warning ? 'border-transparent' : 'border-[#e0e0e0]')}
            disabled={busy} onClick={close}>Cancelar</Button>
          <Button type="submit" className="h-[42px] flex-1 rounded-xl px-3" loading={busy}
            disabled={busy || (scheduling && (editor.infrastructure.isError || !editor.venues.length))}>{submitLabel}</Button>
        </>}
      </div>
    </form>
  </dialog>
}

const notices = {
  warning: { icon: warningIcon, color: 'border-[#ffdca8] bg-[#fcf4e6]' },
  error: { icon: invalidIcon, color: 'border-[#fac5c5] bg-[#fdecec]' },
  closed: { icon: closedIcon, color: 'border-[#e7e7e8] bg-[#f6f6f6]' },
}

function DialogNotice({ title, detail, tone }: { title: string; detail?: string; tone: keyof typeof notices }) {
  const notice = notices[tone]
  return <div role={tone === 'error' ? 'alert' : 'status'}
    className={'flex items-center gap-4 rounded-lg border p-3 text-sm ' + notice.color}>
    <img src={notice.icon} alt="" />
    <div><strong className="font-semibold">{title}</strong>{detail && <p className="text-xs text-[#605e64]">{detail}</p>}</div>
  </div>
}
