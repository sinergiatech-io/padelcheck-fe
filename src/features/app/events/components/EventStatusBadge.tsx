import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { EventStatus } from '../types'
import { getEventStatusChip } from '../event-status-chip'

export function EventStatusBadge({ status, className }: { status: EventStatus; className?: string }) {
  const chip = getEventStatusChip(status)
  return <Badge className={cn(className, chip.className)}>{chip.label}</Badge>
}
