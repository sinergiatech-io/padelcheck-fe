import { Link } from 'react-router-dom'
import { ArrowForwardIcon, UsersIcon } from '@/components/icons/TournamentCardIcons'
import { Button } from '@/components/ui/button'
import { canOpenEventEnrollment } from '../api/events.api'
import { eventCategoryOpenEnrollmentPath, eventCategoryTabPath, getDefaultCategoryTab } from '../category-routes'
import { confirmedPairs } from '../registration-state'
import type { PlayerEventCategory, PlayerEventDetail } from '../types'

type EventCategoryCardProps = {
  event: PlayerEventDetail
  category: PlayerEventCategory
}

export function EventCategoryCard({ event, category }: EventCategoryCardProps) {
  const detailPath = eventCategoryTabPath(event.id, category.id, getDefaultCategoryTab(event.status))
  const count = confirmedPairs(category)

  return (
    <div className="rounded-2xl border border-divider bg-surface p-[15px]">
      <Link to={detailPath} className="flex min-h-14 items-center justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="break-words text-base font-semibold leading-6 text-dark-900">{category.displayName ?? category.name}</p>
          <div className="flex items-center gap-2 text-body-sm font-medium leading-5 text-[#605e64]">
            <UsersIcon size={24} color="#605E64" />
            <span>{count} {count === 1 ? 'pareja' : 'parejas'}</span>
          </div>
        </div>
        <ArrowForwardIcon size={24} color="#605E64" />
      </Link>
      {canOpenEventEnrollment(event, category) && (
        <Button asChild className="relative mt-4 h-10 w-full rounded-[8px] after:absolute after:inset-x-0 after:-inset-y-0.5">
          <Link to={eventCategoryOpenEnrollmentPath(event.id, category.id)}>Inscribirse</Link>
        </Button>
      )}
    </div>
  )
}
