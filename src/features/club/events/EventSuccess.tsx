import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { tournamentPath } from '@/features/public-tournaments/api'
import { primary } from './EventShell'
import './event-success.css'

function CourtCheck({ compact = false }: { compact?: boolean }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 144 144"
    className={compact ? 'size-16 shrink-0' : 'size-36 shrink-0'}>
    <rect x="1" y="1" width="142" height="142" rx="31" fill="#1c1925" stroke="#373443" />
    <g fill="none" stroke="#a6a943" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path className="event-success-court-outer" pathLength="1" d="M34 29H110V115H34Z" />
      <path className="event-success-court-lines" pathLength="1" d="M42 53H102M42 91H102M72 53V91M34 72H110" />
    </g>
    <g className="event-success-check">
      <circle cx="72" cy="72" r="23" fill="#1c1925" />
      <circle cx="72" cy="72" r="18" fill="#c9cf38" />
      <path d="m64 72 5 5 11-11" stroke="#120f18" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </g>
  </svg>
}

export function DraftEventSuccess({ eventName, onContinue }: { eventName: string; onContinue: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  return <div className="flex min-h-dvh flex-col bg-[#120f18] text-[#fefefe]">
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-8 text-center">
      <CourtCheck />
      <div className="flex w-full max-w-md flex-col gap-3">
        <h1 tabIndex={-1} ref={heading} className="text-2xl font-bold leading-tight focus:outline-none md:text-[28px]">
          Torneo creado como borrador
        </h1>
        <p className="break-words text-lg font-semibold">{eventName}</p>
        <p className="text-sm leading-6 text-[#c4c3c7] md:text-base">
          Todavía no está publicado. Desde el evento podés publicarlo o abrir las inscripciones.
        </p>
      </div>
    </main>
    <footer className="px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
      <div className="mx-auto max-w-[32rem]">
        <Button className={primary} type="button" onClick={onContinue}>Seguir configurando</Button>
      </div>
    </footer>
  </div>
}

export function PublishedEventSuccess({ eventId, eventName }: { eventId: string; eventName: string }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [shareState, setShareState] = useState<'copied' | 'manual' | null>(null)
  const url = new URL(tournamentPath(eventId), window.location.origin).href
  useEffect(() => {
    const frame = requestAnimationFrame(() => heading.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [])

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: eventName, url })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setShareState('copied')
    } catch {
      setShareState('manual')
    }
  }

  return <section aria-labelledby="published-event-title" className="rounded-2xl bg-[#120f18] p-4 text-white">
    <div className="flex items-center gap-4">
      <CourtCheck compact />
      <div className="min-w-0">
        <h2 id="published-event-title" tabIndex={-1} ref={heading} className="text-lg font-bold focus:outline-none">Torneo publicado</h2>
        <p className="mt-1 text-sm text-[#c4c3c7]">Ya se puede ver el torneo desde el enlace público.</p>
      </div>
    </div>
    <Button className="mt-3 min-h-11 w-full rounded-lg sm:w-auto" type="button" onClick={() => void share()}>
      Compartir torneo
    </Button>
    <p role="status" className={shareState ? 'mt-2 text-sm text-[#e5e8a0]' : 'sr-only'}>
      {shareState === 'copied' ? 'Enlace copiado.' : shareState === 'manual' ? 'Podés copiar el enlace de abajo.' : ''}
    </p>
    {shareState === 'manual' && <input className="mt-2 w-full rounded-lg border border-[#c4c3c7] bg-white p-2 text-sm text-[#120f18]"
      aria-label="Enlace público del torneo" readOnly value={url} onFocus={event => event.currentTarget.select()} />}
  </section>
}
