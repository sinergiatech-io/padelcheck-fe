import type { ReactNode } from 'react'
import { LoadingSpinner } from '@/components/ui/loading-spinner'
import { ArrowBackIcon } from '@/components/icons/NavigationIcons'
import trophy from './trophy-empty.svg'

export function RankingHeader({ title, onBack, disabled }: { title: string; onBack: () => void; disabled?: boolean }) {
  return <header className="flex h-14 shrink-0 items-center bg-[#100e16] px-4 text-white">
    <button type="button" aria-label="Volver" disabled={disabled} className="flex size-10 items-center justify-center" onClick={onBack}>
      <ArrowBackIcon />
    </button>
    <h1 className="text-xl font-bold leading-7">{title}</h1>
  </header>
}

export function RankingEmpty({ children }: { children: ReactNode }) {
  return <div role="status" className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl border border-[#dfdfdf] px-1 py-1 text-center text-sm font-medium text-[#605e64]">
    <img src={trophy} alt="" width={24} height={24} />
    <p>{children}</p>
  </div>
}

export function RankingLoading({ children }: { children: string }) {
  return <div role="status" className="flex flex-col items-center gap-4 text-sm font-medium text-[#605e64]">
    <LoadingSpinner />
    {children}
  </div>
}
