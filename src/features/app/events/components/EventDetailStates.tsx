import { Skeleton } from '@/components/ui/skeleton'
import error from '@/assets/event-detail/error.svg?url'
import search from '@/assets/event-detail/search.svg?url'
import { cn } from '@/lib/utils'

export function EventDetailSkeleton() {
  return (
    <Skeleton role="status" aria-label="Cargando evento" className="grid gap-4">
      <div className="h-[287px] rounded-xl bg-[#ddd]" />
      <div className="h-5 w-[166px] rounded bg-[#ddd]" />
      <div className="h-[88px] rounded-xl bg-[#ddd]" />
      <div className="h-[88px] rounded-xl bg-[#ddd]" />
    </Skeleton>
  )
}

export function EventDetailNotice({ unavailable, permission }: { unavailable: boolean; permission: string | null }) {
  return (
    <div role="alert" className={cn(
      'flex min-h-[62px] items-center gap-3 rounded-[8px] border px-3 py-2',
      unavailable || permission ? 'border-divider bg-[#f8f8f8]' : 'border-[#fac5c5] bg-[#fdecec]',
    )}>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center"><img src={unavailable ? search : error} alt="" /></span>
      <div>
        <p className="text-sm font-semibold leading-5">{unavailable ? 'Evento no encontrado' : 'No pudimos cargar el evento'}</p>
        <p className="text-xs leading-4 text-[#605e64]">
          {permission ?? (unavailable ? 'Volvé al listado para elegir otro evento.' : 'Revisá tu conexión e intentá de nuevo.')}
        </p>
      </div>
    </div>
  )
}
