import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { EventStatus } from '../types'

const statusMeta: Record<EventStatus, { label: string; variant: 'neutral' | 'primary' | 'success' | 'destructive' }> =
  {
    DRAFT: { label: 'Borrador', variant: 'neutral' },
    PUBLISHED: { label: 'Publicado', variant: 'neutral' },
    INSCRIPTION_OPEN: { label: 'Inscripciones abiertas', variant: 'primary' },
    INSCRIPTION_CLOSED: { label: 'Cerrado', variant: 'neutral' },
    IN_PROGRESS: { label: 'Torneo en curso', variant: 'success' },
    FINISHED: { label: 'Finalizado', variant: 'success' },
    CANCELLED: { label: 'Cancelado', variant: 'destructive' },
  }

const detailStyles: Partial<Record<EventStatus, string>> = {
  PUBLISHED: 'border-transparent bg-[#b5ebcd] text-[12px] leading-4',
  INSCRIPTION_CLOSED: 'border-transparent bg-[#f7ad36] text-dark-900',
  IN_PROGRESS: 'border-transparent bg-[#6298f8] text-dark-900',
  FINISHED: 'border-transparent bg-[#e0dfe0] text-dark-900',
}

export function EventStatusBadge({ status, className, detail = false, clubHub = false }: { status: EventStatus; className?: string; detail?: boolean; clubHub?: boolean }) {
  const meta = statusMeta[status]
  return (
    <Badge variant={meta.variant} className={cn(className, (detail || status === 'PUBLISHED') && detailStyles[status], clubHub && status === 'DRAFT' && 'border-transparent bg-[#adadad] text-dark-900',
      clubHub && status === 'CANCELLED' && 'border-transparent bg-[#f56868] text-dark-900')}>
      {detail && status === 'INSCRIPTION_CLOSED' ? 'Inscripciones cerradas' : meta.label}
    </Badge>
  )
}
