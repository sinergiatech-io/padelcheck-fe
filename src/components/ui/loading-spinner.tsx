export function LoadingSpinner() {
  return <span aria-hidden="true" className="block size-[72px] animate-spin rounded-full bg-[conic-gradient(#c9cf38_15%,#fefefe_60%)] p-[10px] motion-reduce:animate-none">
    <span className="block size-full rounded-full bg-[#fefefe]" />
  </span>
}

export function SectionLoading({ label }: { label: string }) {
  return <div role="status" className="flex min-h-36 items-center justify-center py-6">
    <LoadingSpinner />
    <span className="sr-only">{label}</span>
  </div>
}
