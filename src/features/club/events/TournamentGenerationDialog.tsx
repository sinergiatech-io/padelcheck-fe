import { useId, useRef } from 'react'
import spinner from '@/assets/club-events/generation-spinner.svg'
import spinnerArc from '@/assets/club-events/generation-spinner-arc.svg'
import { Button } from '@/components/ui/button'
import type { Division } from './division-model'
import type { ClubEventDetail } from './event-model'
import { AutoSchedulingOption } from './AutoSchedulingOption'
import { generationSummary, incompleteNote, notEnoughPairs, schedulingOptions } from './tournament-generation'
import { useTournamentGeneration } from './use-tournament-generation'
import { useModalDialog } from '@/lib/modal-dialog'

export function TournamentGenerationDialog({ clubId, event, divisions, close }: {
  clubId: string; event: ClubEventDetail; divisions: Division[]; close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  const summary = generationSummary(divisions)
  const categoryTotal = summary.total.replace(/división|divisiones/, text => text === 'división' ? 'categoría' : 'categorías')
  const { mode, check, select, retry, busy, autoBlocked, error, generate } = useTournamentGeneration(clubId, event, close)
  const blocked = summary.insufficient || divisions.length === 0 || mode === null || autoBlocked
  const errorMessage = error ?? (summary.insufficient ? notEnoughPairs : null)
  useModalDialog(dialog)

  return <dialog ref={dialog} aria-labelledby={title} aria-busy={busy}
    onCancel={keyboard => { keyboard.preventDefault(); if (!busy) close() }}
    className="m-0 mt-auto max-h-[90dvh] w-full max-w-none rounded-t-2xl bg-[#fefefe] p-0 text-[#120f18] backdrop:bg-black/45 sm:m-auto sm:max-w-[420px] sm:rounded-2xl">
    <form className="flex flex-col gap-4 px-6 pb-9 pt-6" onSubmit={submit => {
      submit.preventDefault()
      if (!blocked) void generate()
    }}>
      <div className="h-1 w-10 rounded-full bg-[#dedede] sm:hidden" aria-hidden="true" />
      <header>
        <h2 id={title} className="text-xl font-bold leading-7"><span className="md:hidden">Generar zonas y cruces</span><span className="hidden md:inline">Generar torneo</span></h2>
        {errorMessage ? <p role="alert" className="mt-1 text-sm font-medium text-[#a61414]">{errorMessage}</p>
          : <p className="mt-1 text-sm font-medium text-[#605e64]"><span className="md:hidden">Se crearán las zonas y los cruces de cada categoría.</span><span className="hidden md:inline">Se crearán zonas, partidos y cuadro eliminatorio.</span></p>}
      </header>
      <div className="rounded-lg bg-[#f2f2f2] px-3 pb-3 pt-2">
        <p className="text-xs text-[#605e64]">Resumen</p>
        <p className="mt-0.5 text-sm font-medium"><span className="md:hidden">{categoryTotal}</span><span className="hidden md:inline">{summary.total}</span></p>
        <p className="text-xs text-[#605e64]">{summary.breakdown}</p>
      </div>
      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold">Modo de programación</legend>
        <AutoSchedulingOption check={check} checked={mode === 'AUTO'} select={() => select('AUTO')} retry={retry}
          incompleteNote={incompleteNote(event)} />
        {schedulingOptions.slice(1).map(option => <label key={option.mode}
          className="flex min-h-24 cursor-pointer items-center gap-3 rounded-xl border border-[#929195] px-[15px] py-3 has-[:checked]:border-[#838815] has-[:checked]:bg-[#f8f8e9] has-[:checked]:ring-1 has-[:checked]:ring-inset has-[:checked]:ring-[#838815]">
          <span className="flex-1">
            <span className="block text-base font-semibold leading-6">{option.title}</span>
            <span className="mt-0.5 block text-sm font-medium leading-5 text-[#605e64]"><span className="md:hidden">{option.hint.replace('zonas y cuadro', 'zonas y cruces')}</span><span className="hidden md:inline">{option.hint}</span></span>
          </span>
          <input type="radio" name="schedulingMode" value={option.mode} className="size-5 shrink-0 accent-[#838815]"
            checked={mode === option.mode} onChange={() => select(option.mode)} />
        </label>)}
      </fieldset>
      <div className="grid grid-cols-2 gap-3.5">
        <Button type="button" variant="secondary" className="h-11 rounded-lg border-[#929195] text-[#605e64]"
          disabled={busy} onClick={close}>Cancelar</Button>
        <Button type="submit" loading={busy} loadingLabel="Generando zonas y cruces" disabled={blocked}
          className={'h-11 rounded-lg bg-[#c9cf38] disabled:opacity-100 ' + (!busy ? 'disabled:bg-[#e3e3e5] disabled:text-[#605e64]' : '')}>
          {busy ? <><span className="relative hidden size-4 md:block" aria-hidden="true">
            <img src={spinner} alt="" className="absolute inset-0" />
            <img src={spinnerArc} alt="" className="absolute inset-0 motion-safe:animate-spin" />
          </span><span role="status" className="hidden md:inline">Generando…</span></> : 'Generar'}
        </Button>
      </div>
    </form>
  </dialog>
}
