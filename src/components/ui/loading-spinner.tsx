import { cn } from '@/lib/utils'

/** Brand loader. `className` can resize it (e.g. `size-[18px] p-[2.5px]` keeps the 72px ring proportions). */
export function LoadingSpinner({ className }: { className?: string } = {}) {
  return <span aria-hidden="true" className={cn('block size-[72px] animate-spin rounded-full bg-[conic-gradient(#c9cf38_15%,#fefefe_60%)] p-[10px] motion-reduce:animate-none', className)}>
    <span className="block size-full rounded-full bg-[#fefefe]" />
  </span>
}

export function SectionLoading({ label }: { label: string }) {
  return <div role="status" className="flex min-h-36 items-center justify-center py-6">
    <LoadingSpinner />
    <span className="sr-only">{label}</span>
  </div>
}
