import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Native date/time controls. iOS Safari draws these as a button and, unless appearance is none, forces
 * box-sizing: content-box plus an intrinsic min-width/min-height on them. With the default w-full, h-* and
 * padding they then end up taller than the text fields beside them and overflow their container.
 * appearance-none turns that adjustment off; flex items-center keeps the value vertically centered
 * (display: block top-aligns it in WebKit). The event-date-input class (globals.css) normalizes the value box.
 */
// Inline copies of fixture-calendar.svg / fixture-clock.svg (match cards): 16px, stroke #6B7280.
function CalendarIcon() {
  return <svg aria-hidden="true" width={16} height={16} viewBox="0 0 15.9902 15.9902" fill="none" stroke="#6B7280" strokeWidth={1.33252} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5.33008 1.33203V3.99707" /><path d="M10.6602 1.33203V3.99707" />
    <path d="M3.33129 2.66503H12.6589C13.3948 2.66503 13.9914 3.26162 13.9914 3.99755V13.3252C13.9914 14.0611 13.3948 14.6577 12.6589 14.6577H3.33129C2.59536 14.6577 1.99878 14.0611 1.99878 13.3252V3.99755C1.99878 3.26162 2.59536 2.66503 3.33129 2.66503Z" />
    <path d="M1.99854 6.66211H13.9912" />
  </svg>
}
function ClockIcon() {
  return <svg aria-hidden="true" width={16} height={16} viewBox="0 0 15.9902 15.9902" fill="none" stroke="#6B7280" strokeWidth={1.33252} strokeLinecap="round" strokeLinejoin="round">
    <path d="M14.6577 7.99462C14.6577 11.6743 11.6747 14.6572 7.9951 14.6572C4.31546 14.6572 1.33252 11.6743 1.33252 7.99462C1.33252 4.31497 4.31546 1.33203 7.9951 1.33203C11.6747 1.33203 14.6577 4.31497 14.6577 7.99462Z" />
    <path d="M7.99512 3.99707V7.99462L10.6602 9.32714" />
  </svg>
}

const TEMPORAL_TYPES = new Set(['date', 'time', 'datetime-local', 'month', 'week'])
const TEMPORAL_CLASS =
  'event-date-input flex items-center min-h-0 min-w-0 max-w-full appearance-none box-border py-0 text-left'

/**
 * App icons on the right of date/time fields (same calendar/clock as the match cards: 16px, #6B7280).
 * The field is wrapped in a relative box and app-temporal-icon-input (globals.css) stretches the native
 * picker indicator, made transparent, over the whole input so a tap anywhere opens the native picker.
 */
const ICON_TYPES = new Set(['date', 'time', 'datetime-local', 'month', 'week'])

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    const withIcon = !!type && ICON_TYPES.has(type)
    const input = (
      <input
        type={type}
        className={cn(
          'flex h-9 w-full rounded-md border border-divider bg-surface px-3 py-2 text-body text-dark-900 shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-dark-900 placeholder:text-dark-700/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-50',
          type && TEMPORAL_TYPES.has(type) && TEMPORAL_CLASS,
          className,
          // After className so a caller's px-* does not take the icon space back.
          withIcon && 'app-temporal-icon-input relative !pr-9',
        )}
        ref={ref}
        {...props}
      />
    )
    if (!withIcon) return input
    return (
      <span data-slot="temporal-input" className="relative block min-w-0 max-w-full">
        {input}
        <span
          aria-hidden="true"
          data-slot="temporal-icon"
          className="pointer-events-none absolute right-3 top-1/2 flex h-4 w-4 -translate-y-1/2"
        >
          {type === 'time' ? <ClockIcon /> : <CalendarIcon />}
        </span>
      </span>
    )
  },
)
Input.displayName = 'Input'

/** Wrap input with optional left icon; add pl-10 to Input when using left slot. */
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
