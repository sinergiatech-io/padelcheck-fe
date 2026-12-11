import { Skeleton } from '@/components/ui/skeleton'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { MyTournamentCard } from '../components/MyTournamentCard'
import { MyTournamentsTabs } from '../components/MyTournamentsTabs'
import { useMyTournamentsQuery } from '../hooks/use-my-tournaments-query'
import type { MyTournamentTab } from '../types'

function MyTournamentsSkeleton({ tab }: { tab: MyTournamentTab }) {
  const history = tab === 'historial'

  return (
    <Skeleton
      role="status"
      aria-label={history ? 'Cargando historial de torneos' : 'Cargando torneos activos'}
      className={cn('grid gap-2', history ? 'pt-1.5 max-md:-translate-x-2' : 'pt-[3px]')}
    >
      {[0, 1].map(card => (
        <div
          key={card}
          aria-hidden="true"
          className={cn('rounded-2xl bg-[#dfdfdf]', history ? 'h-[216px]' : 'h-[212px]')}
        />
      ))}
    </Skeleton>
  )
}

export function MyTournamentsPage() {
  const [params, setParams] = useSearchParams()
  const activeTab: MyTournamentTab = params.get('tab') === 'historial' ? 'historial' : 'activos'
  const query = useMyTournamentsQuery(activeTab)
  const variant = activeTab === 'activos' ? 'active' : 'history'

  return (
    <div className="-mt-4 mx-auto flex w-full max-w-[402px] flex-col md:mt-0 md:max-w-3xl">
      <div className="relative z-10 -mx-4 md:mx-0">
        <MyTournamentsTabs activeTab={activeTab} onChange={tab => setParams({ tab }, { replace: true })} />
      </div>
      <div className="flex flex-col gap-2 py-4">
        {query.isPending && <MyTournamentsSkeleton tab={activeTab} />}
        {query.isError && <div role="status" className="text-body-sm">
          <p>No pudimos cargar los torneos.</p>
          <Button variant="link" onClick={() => { void query.refetch() }}>Reintentar</Button>
        </div>}
        {query.isSuccess && query.rows.length === 0 ? (
          <p className="text-body-sm text-[#605e64]">
            {activeTab === 'activos' ? 'No tenés torneos activos.' : 'No hay torneos en tu historial.'}
          </p>
        ) : (
          query.rows.map((tournament) => (
            <MyTournamentCard key={tournament.id} tournament={tournament} variant={variant} />
          ))
        )}
        {query.hasNextPage && <Button variant="secondary" loading={query.isFetchingNextPage}
          onClick={() => { void query.fetchNextPage() }}>Ver más</Button>}
      </div>
    </div>
  )
}
