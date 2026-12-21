import { useEffect, useRef, useState } from 'react'
import { listenForUnexpectedFailure } from '@/lib/http-client'
import { openModalDialog } from '@/lib/modal-dialog'
import { HelpContent } from './HelpPage'

export function ReportNotice() {
  const [offer, setOffer] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => listenForUnexpectedFailure(() => setOffer(true)), [])
  if (!offer) return null
  return <>
    <div role="alert" className="fixed inset-x-4 bottom-24 z-[100] mx-auto flex max-w-sm items-center justify-between rounded-xl bg-[#120f18] px-4 text-sm text-white shadow-lg">
      <button className="py-4 font-medium" onClick={() => openModalDialog(dialog.current)}>Reportar un problema</button>
      <button className="p-3" onClick={() => setOffer(false)}>Cerrar</button>
    </div>
    <dialog ref={dialog} onClose={() => setOffer(false)} aria-label="Reportar un problema" className="m-auto max-h-[95dvh] w-full max-w-xl rounded-xl backdrop:bg-black/50">
      <HelpContent failure back={() => dialog.current?.close()} dismissible />
    </dialog>
  </>
}
