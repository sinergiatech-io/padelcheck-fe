import { useNavigate } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { TrophyFilledIcon } from '@/components/icons/TrophyIcon'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { eventCategoryTabPath, isCategoryTab } from '../category-routes'
import type { PlayerEventCategory, PlayerEventDetail } from '../types'

type CategorySelectorProps = {
  event: PlayerEventDetail
  category: PlayerEventCategory
  activeTab: string
}

export function CategorySelector({ event, category, activeTab }: CategorySelectorProps) {
  const navigate = useNavigate()
  const tab = isCategoryTab(activeTab) ? activeTab : 'inscripciones'
  return <CategoryPicker categoryId={category.id}
    options={event.categories.map(item => ({ id: item.id, name: item.displayName ?? item.name }))}
    onSelect={id => navigate(eventCategoryTabPath(event.id, id, tab))} />
}

export function CategoryPicker({ categoryId, options, onSelect }: {
  categoryId: string; options: { id: string; name: string }[]; onSelect: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative px-2 py-4" ref={ref} onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        setOpen(false)
        ref.current?.querySelector('button')?.focus()
      }
    }}>
      <button
        type="button"
        aria-expanded={open}
        className="flex h-10 w-full items-center justify-between rounded-lg border border-[#b6b5b7] bg-surface px-4 md:h-auto md:py-2"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="flex min-w-0 items-center gap-2 text-body-sm font-medium leading-8 text-dark-900">
          <span className="shrink-0"><TrophyFilledIcon size={24} color="#C9CF38" /></span>
          <span className="truncate">{options.find(item => item.id === categoryId)?.name}</span>
        </span>
        <ChevronDown className={cn('ml-2 size-4 shrink-0 text-dark-700 transition-transform md:size-6', open && 'rotate-180')} />
      </button>
      {open ? (
        <div className="absolute left-2 right-2 top-full z-20 mt-1 overflow-hidden rounded-lg border border-divider bg-surface shadow-lg">
          {options.map((item) => (
            <button
              key={item.id}
              type="button"
              className={cn(
                'flex w-full items-center gap-2 px-4 py-3 text-left text-body-sm',
                item.id === categoryId ? 'bg-[#FAFAEB] font-semibold text-dark-900' : 'text-dark-700 hover:bg-background',
              )}
              onClick={() => { setOpen(false); onSelect(item.id); ref.current?.querySelector('button')?.focus() }}
            >
              <TrophyFilledIcon size={20} color="#C9CF38" />
              {item.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
