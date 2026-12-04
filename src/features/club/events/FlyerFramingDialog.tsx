import { useEffect, useId, useRef, useState, type PointerEvent } from 'react'
import { Button } from '@/components/ui/button'
import { useModalDialog } from '@/lib/modal-dialog'

export function FlyerFramingDialog({ file, close, confirm }: {
  file: File
  close: () => void
  confirm: (position: number) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  const drag = useRef<{ pointer: number; y: number; position: number; overflow: number } | null>(null)
  const [url, setUrl] = useState('')
  const [position, setPosition] = useState(50)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  useModalDialog(dialog)

  useEffect(() => {
    const source = URL.createObjectURL(file)
    setUrl(source)
    return () => URL.revokeObjectURL(source)
  }, [file])

  function beginDrag(event: PointerEvent<HTMLImageElement>) {
    if (!ready || !event.isPrimary || event.button !== 0) return
    const image = event.currentTarget
    const { width, height } = image.getBoundingClientRect()
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight)
    const overflow = image.naturalHeight * scale - height
    if (overflow <= 0) return
    image.setPointerCapture(event.pointerId)
    drag.current = { pointer: event.pointerId, y: event.clientY, position, overflow }
  }

  function moveDrag(event: PointerEvent<HTMLImageElement>) {
    const start = drag.current
    if (!start || start.pointer !== event.pointerId) return
    const next = start.position + (start.y - event.clientY) / start.overflow * 100
    setPosition(Math.max(0, Math.min(100, Math.round(next))))
  }

  return <dialog ref={dialog} aria-labelledby={title} className="w-[calc(100%-32px)] max-w-md rounded-2xl bg-[#fefefe] p-0 text-[#120f18] backdrop:bg-black/45"
    onCancel={event => { event.preventDefault(); close() }}>
    <div className="flex flex-col gap-4 p-4">
      <header>
        <h2 id={title} className="text-lg font-semibold">Ajustar encuadre</h2>
        <p className="mt-1 text-sm text-[#605e64]">Mové el flyer para elegir qué parte se ve en la tarjeta.</p>
      </header>
      <div className="h-[111px] overflow-hidden rounded-xl bg-[#120f18]">
        {url && !failed && <img src={url} alt="Vista previa del flyer" draggable={false}
          className="h-full w-full touch-none cursor-grab select-none object-cover active:cursor-grabbing"
          style={{ objectPosition: 'center ' + position + '%' }}
          onLoad={() => setReady(true)} onError={() => setFailed(true)}
          onPointerDown={beginDrag} onPointerMove={moveDrag} onLostPointerCapture={() => { drag.current = null }} />}
      </div>
      {failed ? <p role="alert" className="text-sm text-red-700">No pudimos abrir la imagen. Probá con otro archivo.</p>
        : <label className="flex flex-col gap-2 text-sm text-[#605e64]">Posición vertical
          <input type="range" min={0} max={100} value={position} disabled={!ready} className="w-full accent-[#838815]"
            onChange={event => setPosition(event.currentTarget.valueAsNumber)} />
        </label>}
      <div className="flex gap-2">
        <Button type="button" variant="secondary" className="flex-1" onClick={close}>Cancelar</Button>
        <Button type="button" className="flex-1" disabled={!ready || failed} onClick={() => confirm(position)}>Confirmar</Button>
      </div>
    </div>
  </dialog>
}
