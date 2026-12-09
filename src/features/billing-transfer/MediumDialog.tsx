import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { MEDIUM_OPTIONS, type ChoosableMedium } from './transfer-model'
import { openModalDialog } from '@/lib/modal-dialog'

/** Mercado Pago / transfer radio group (KAN-270). Lime only as border/background, text stays #120F18. */
export function MediumChoice({ medium, busy, onSelect }: { medium: ChoosableMedium | null; busy: boolean; onSelect: (medium: ChoosableMedium) => void }) {
  return <div role="radiogroup" aria-label="Medio de pago" className="flex flex-col gap-2">
    {MEDIUM_OPTIONS.map((option) => {
      const selected = medium === option.value
      return <button key={option.value} type="button" role="radio" aria-checked={selected} disabled={busy} onClick={() => onSelect(option.value)}
        className={`rounded-xl border p-3 text-left text-[#120f18] ${selected ? 'border-[#c9cf38] bg-[#fafaeb]' : 'border-[#e7e7e8]'}`}>
        <span className="block text-sm font-semibold">{option.label}</span>
        <span className="mt-1 block text-xs leading-4 text-[#605e64]">{option.detail}</span>
      </button>
    })}
  </div>
}

export interface MediumPanelProps {
  planCode: string
  medium: ChoosableMedium | null
  busy: boolean
  error?: string | null
  /** Short line under the options; may depend on the chosen medium. */
  note: string
  /** Action label per medium, e.g. «Ver datos para transferir» / «Continuar al pago». */
  confirmLabel: string
  loadingLabel?: string
  onSelect: (medium: ChoosableMedium) => void
  onCancel: () => void
  onConfirm: () => void
}

/** «¿Cómo querés pagar ELITE?» panel: header, options, note, Cancelar + action. Shared by /club/plan and the club onboarding. */
export function MediumPanel({ planCode, medium, busy, error, note, confirmLabel, loadingLabel = 'Procesando…', onSelect, onCancel, onConfirm }: MediumPanelProps) {
  return <>
    <header className="flex h-14 items-center justify-between border-b border-[#e7e7e8] pl-4 pr-2">
      <h2 className="text-sm font-semibold">¿Cómo querés pagar {planCode}?</h2>
      <button type="button" aria-label="Cerrar" className="h-9 px-2 text-sm" disabled={busy} onClick={onCancel}>Cerrar</button>
    </header>
    <div className="flex flex-col gap-4 p-6 text-sm">
      {error && <p role="alert" className="text-sm text-[#aa3030]">{error}</p>}
      <MediumChoice medium={medium} busy={busy} onSelect={onSelect} />
      <p className="text-xs leading-4 text-[#605e64]">{note}</p>
      <div className="flex gap-3 border-t border-[#e7e7e8] pt-4">
        <Button variant="secondary" className="h-11 flex-1 rounded-lg border-0 bg-[#e7e7e8]" disabled={busy} onClick={onCancel}>Cancelar</Button>
        <Button className="h-11 flex-1 rounded-lg" disabled={!medium || busy} loading={busy} loadingLabel={loadingLabel} loadingMobileOnly={false} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </div>
  </>
}

/** Modal version of {@link MediumPanel} with the same native <dialog> as the /club/plan journey. Escape = Cancelar. */
export function MediumDialog({ open, ...panel }: MediumPanelProps & { open: boolean }) {
  const element = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = element.current
    if (!node) return
    if (open) openModalDialog(node)
    if (!open && node.open) node.close()
  }, [open])
  if (!open) return null
  return <dialog ref={element} aria-modal="true" onCancel={(event) => { event.preventDefault(); if (!panel.busy) panel.onCancel() }}
    className="w-[calc(100%-28px)] max-w-[374px] rounded-2xl bg-[#fefefe] p-0 text-[#120f18] backdrop:bg-black/40">
    <MediumPanel {...panel} />
  </dialog>
}
