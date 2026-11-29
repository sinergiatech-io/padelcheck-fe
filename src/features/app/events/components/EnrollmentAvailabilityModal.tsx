import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { useEnrollmentModal } from '../context/EnrollmentModalContext'

export function EnrollmentAvailabilityModal({ categoryName }: { categoryName: string }) {
  const { isOpen, close } = useEnrollmentModal()
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    if (element && isOpen && !element.open) element.showModal()
    if (element?.open && !isOpen) element.close()
  }, [isOpen])

  return (
    <dialog ref={dialog} onClose={close} aria-labelledby="enrollment-availability-title"
      className="w-[calc(100%-2rem)] max-w-[375px] overflow-hidden rounded-2xl bg-surface p-0 text-dark-900 shadow-lg backdrop:bg-black/40">
      <h2 id="enrollment-availability-title" className="border-b border-divider px-4 py-4 text-body-sm font-bold">Nueva inscripción</h2>
      <div className="grid gap-3 p-6">
        <p className="text-body-sm font-semibold">{categoryName}</p>
        <p className="text-body-sm text-dark-700">La inscripción en línea todavía no está disponible.</p>
        <Button type="button" className="mt-2 h-11" onClick={close}>Cerrar</Button>
      </div>
    </dialog>
  )
}
