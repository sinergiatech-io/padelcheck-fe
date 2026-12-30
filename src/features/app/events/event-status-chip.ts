import type { EventStatus } from './types'

/**
 * Única fuente de texto y color de los chips de estado de eventos/torneos (club, jugador y público; listados y detalles).
 * Paleta del detalle (diseño KAN-58), con Borrador y Cancelado como en el hub del club. Texto oscuro en todos los chips.
 */
export const eventStatusChips: Record<EventStatus, { label: string; className: string }> = {
  DRAFT: { label: 'Borrador', className: 'border-transparent bg-[#adadad] text-dark-900' },
  PUBLISHED: { label: 'Publicado', className: 'border-transparent bg-[#b5ebcd] text-dark-900' },
  INSCRIPTION_OPEN: { label: 'Inscripciones abiertas', className: 'border-transparent bg-primary-500 text-dark-900' },
  INSCRIPTION_CLOSED: { label: 'Inscripciones cerradas', className: 'border-transparent bg-[#f7ad36] text-dark-900' },
  IN_PROGRESS: { label: 'Torneo en curso', className: 'border-transparent bg-[#6298f8] text-dark-900' },
  FINISHED: { label: 'Finalizado', className: 'border-transparent bg-[#e0dfe0] text-dark-900' },
  CANCELLED: { label: 'Cancelado', className: 'border-transparent bg-[#f56868] text-dark-900' },
}

export function getEventStatusChip(status: EventStatus) {
  return eventStatusChips[status]
}
