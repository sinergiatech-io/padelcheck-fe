import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Native date/time controls. iOS Safari draws these as a button and, unless `appearance` is none, forces
 * `box-sizing: content-box` plus an intrinsic min-width/min-height on them. With the default `w-full`, `h-*` and
 * padding they then end up taller than the text fields beside them and overflow their container.
 * `appearance-none` turns that adjustment off; `flex items-center` keeps the value vertically centered
 * (`display: block` top-aligns it in WebKit). The `event-date-input` class (globals.css) normalizes the value box.
 */
const TEMPORAL_TYPES = new Set(['date', 'time', 'datetime-local', 'month', 'week'])
const TEMPORAL_CLASS =
  'event-date-input flex items-center min-h-0 min-w-0 max-w-full appearance-none box-border py-0 text-left'

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-9 w-full rounded-md border border-divider bg-surface px-3 py-2 text-body text-dark-900 shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-dark-900 placeholder:text-dark-700/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-50',
          type && TEMPORAL_TYPES.has(type) && TEMPORAL_CLASS,
          className,
        )}
        ref={ref}
        {...props}
      />
    )
  },
)
Input.displayName = 'Input'

/** Wrap input with optional left icon; add `pl-10` to Input when using left slot. */
function InputGroup({
  className,
  left,
  children,
}: {
  className?: string
  left?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className={cn('relative', className)}>
      {left != null ? (
        <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 text-dark-700">
          {left}
        </span>
      ) : null}
      {children}
    </div>
  )
}

export { Input, InputGroup }
