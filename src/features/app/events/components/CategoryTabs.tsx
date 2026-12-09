import { useEffect, useRef } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { CATEGORY_TABS, CATEGORY_TAB_LABELS, eventCategoryTabPath } from '../category-routes'
import { CategoryTabIcon } from './CategoryTabIcons'
import type { CategoryTab } from '../types'

export function CategoryTabs() {
  const { eventId = '', categoryId = '', tab: activeTab } = useParams()
  return <CategoryTabBar activeTab={activeTab} pathFor={tab => eventCategoryTabPath(eventId, categoryId, tab)} />
}

export function CategoryTabBar({ activeTab, ...action }: { activeTab?: string } &
  ({ pathFor: (tab: CategoryTab) => string } | { onSelect: (tab: CategoryTab) => void })) {
  const tabs = useRef<HTMLElement>(null)
  useEffect(() => {
    const nav = tabs.current
    const selected = nav?.querySelector<HTMLElement>('[aria-current="page"], [aria-pressed="true"]')
    if (!nav || !selected) return
    const bounds = nav.getBoundingClientRect()
    const item = selected.getBoundingClientRect()
    if (item.left < bounds.left) nav.scrollLeft -= bounds.left - item.left
    else if (item.right > bounds.right) nav.scrollLeft += item.right - bounds.right
  }, [activeTab])

  return (
    <nav ref={tabs} aria-label="Pestañas de la categoría" className="flex overflow-x-auto border-b border-t border-[#b6b5b7] bg-surface">
      {CATEGORY_TABS.map((tab) => {
        const selected = activeTab === tab
        const className = cn('flex h-[57px] shrink-0 items-center gap-1.5 px-1.5 py-4 text-body-sm leading-6 sm:gap-2 sm:px-2',
          selected ? 'border-b border-primary-600 bg-[#FAFAEB] font-semibold text-primary-600'
            : 'bg-surface font-medium text-[#605e64]')
        const content = <>
          <CategoryTabIcon tab={tab} size={20} color={selected ? '#B7BC33' : '#605E64'} />
          {CATEGORY_TAB_LABELS[tab]}
        </>
        return 'pathFor' in action ? (
          <NavLink key={tab} to={action.pathFor(tab)} replace className={className}>{content}</NavLink>
        ) : (
          <button key={tab} type="button" aria-pressed={selected} className={className} onClick={() => action.onSelect(tab)}>{content}</button>
        )
      })}
    </nav>
  )
}
