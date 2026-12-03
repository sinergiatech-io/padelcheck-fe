import { useState } from 'react'
import { bankRows, canTransfer, type BankDetails } from './transfer-model'

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setCopied(true); window.setTimeout(() => setCopied(false), 2000) } catch { /* clipboard unavailable: the value stays visible to copy by hand */ }
  }
  return (
    <button type="button" onClick={() => void copy()} aria-label={`Copiar ${label}`}
      className="shrink-0 rounded-[8px] border border-[#b6b5b7] bg-white px-3 py-1 text-xs font-medium text-[#120F18] hover:bg-[#FAFAEB]">
      {copied ? 'Copiado' : 'Copiar'}
    </button>
  )
}

/** Bank details for a transfer (KAN-270). Fields the platform owner did not save are hidden. */
export function TransferDetails({ details, planName }: { details: BankDetails; planName?: string }) {
  const rows = bankRows(details)
  return (
    <div className="flex flex-col gap-3">
      {planName && <p className="text-sm text-[#605E64]">Transferí el valor del plan {planName}. Lo activamos cuando confirmemos el pago.</p>}
      {canTransfer(details) ? (
        <dl className="divide-y divide-[#e7e7e8] rounded-[12px] border border-[#e7e7e8] bg-white">
          {rows.map(row => (
            <div key={row.key} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <dt className="text-xs font-medium text-[#605E64]">{row.label}</dt>
                <dd className="break-all text-sm font-semibold text-[#120F18]">{row.value}</dd>
              </div>
              {row.copy && <CopyButton value={row.value} label={row.label} />}
            </div>
          ))}
        </dl>
      ) : (
        <p role="status" className="rounded-[12px] border border-[#e7e7e8] bg-[#FAFAEB] px-4 py-3 text-sm text-[#120F18]">
          Los datos para transferir todavía no están cargados. Tu pedido quedó registrado y te vamos a contactar para completar el pago.
        </p>
      )}
      {details.instructions && <p className="whitespace-pre-line text-sm text-[#605E64]">{details.instructions}</p>}
    </div>
  )
}
