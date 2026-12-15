import type { ReactNode } from 'react'
import spinner from '@/assets/ui/button-spinner.svg?url'
import { cn } from '@/lib/utils'

/** Preserve the label's geometry while replacing it visually with a spinner, at every width. */
export function ButtonLoadingContent({
  loading,
  children,
}: {
  loading: boolean
  children: ReactNode
}) {
  return (
    <span className="inline-grid items-center justify-items-center" aria-hidden={loading || undefined}>
      <span className={cn('[grid-area:1/1] inline-flex items-center justify-center gap-2', loading && 'invisible')}>
        {children}
      </span>
      {loading && (
        <img
          src={spinner}
          alt=""
          width={20}
          height={20}
          className="[grid-area:1/1] h-5 w-5 animate-spin [animation-duration:800ms] motion-reduce:animate-none"
        />
      )}
    </span>
  )
}
