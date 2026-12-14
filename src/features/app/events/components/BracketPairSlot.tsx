import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { bracketPairSlot } from '@/features/club/events/match-fixture'
import './bracket-pair-slot.css'

const revealDuration = 200

export function BracketPairSlot({ names, placeholder, qualifierId, ready, className }: ReturnType<typeof bracketPairSlot> & {
  ready: boolean
  className: string
}) {
  const previousPlaceholder = useRef<string | null>(null)
  const [reveal, setReveal] = useState<{ label: string; qualifierId: string } | null>(null)

  useLayoutEffect(() => {
    // A placeholder while the first standings request is loading isn't a live change.
    const previous = previousPlaceholder.current
    previousPlaceholder.current = ready ? placeholder : null
    if (ready && previous && qualifierId && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setReveal({ label: previous, qualifierId })
    }
  }, [placeholder, qualifierId, ready])

  useEffect(() => {
    if (!reveal) return
    const timeout = window.setTimeout(() => setReveal(null), revealDuration + 50)
    return () => window.clearTimeout(timeout)
  }, [reveal])

  const transitioning = ready && reveal && reveal.qualifierId === qualifierId
  return <span className={'relative flex min-w-0 flex-1 flex-col justify-center ' + className}>
    <span className={transitioning ? 'bracket-pair-enter' : undefined}>
      {names.map((name, index) => <span key={index} className="block truncate" title={name}>{name}</span>)}
    </span>
    {transitioning && <span aria-hidden="true"
      className="bracket-placeholder-exit pointer-events-none absolute inset-0 flex items-center justify-start px-[inherit] motion-reduce:hidden">
      <span className="min-w-0 truncate">{reveal.label}</span>
    </span>}
  </span>
}
