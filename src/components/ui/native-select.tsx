import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Native select with the app chevron on the right (same as the match cards: #6B7280), instead of each
 * browser's own arrow. appearance-none hides the native arrow; the native picker still opens on tap.
 * className goes to the select (each screen keeps its own size/border classes); wrapperClassName to the relative box.
 */
// Inline copy of fixture-chevron.svg (match cards): 16px, stroke #6B7280.
function ChevronIcon() {
  return <svg aria-hidden="true" width={16} height={16} viewBox="0 0 19.9832 19.9832" fill="none" stroke="#6B7280" strokeWidth={1.66527} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.9958 7.49371L9.99161 12.4895L14.9874 7.49371" />
  </svg>
}

const NativeSelect = React.forwardRef<
  HTMLSelectElement,
  React.ComponentProps<'select'> & { wrapperClassName?: string }
>(({ className, wrapperClassName, children, ...props }, ref) => (
    <span data-slot="native-select"
      // Size the box like the original <select>: full row when the select is w-full, otherwise shrink-to-fit
      // (selects are replaced elements, so grid/flex parents don't stretch them), keeping the chevron on the select.
      className={cn(
        'relative inline-block max-w-full align-top justify-self-start self-start',
        'has-[>select.w-full]:block has-[>select.w-full]:justify-self-stretch has-[>select.w-full]:self-stretch',
        wrapperClassName,
      )}>
    <select
      ref={ref}
      // No base look: every screen keeps its own size/border classes; only the native arrow is replaced.
      className={cn(className, 'appearance-none !pr-9')}
      {...props}
    >
      {children}
    </select>
    <span
      aria-hidden="true"
      data-slot="native-select-icon"
      className="pointer-events-none absolute right-3 top-1/2 flex h-4 w-4 -translate-y-1/2"
    >
      <ChevronIcon />
    </span>
  </span>
))
NativeSelect.displayName = 'NativeSelect'

export { NativeSelect }
