import { Button } from '@/components/ui/button'
import { Banner } from '@/features/club/events/division-ui'
import { axisLabel, groupPlayerRankings, usePlayerRankings, useRankingCategories } from './ranking-api'
import { RankingEmpty } from './ranking-ui'

export function PlayerRanking({ playerId }: { playerId: string }) {
  const ranking = usePlayerRankings(playerId)
  const needsCategories = Boolean(ranking.data?.some(row => row.categoryId !== null))
  const categories = useRankingCategories()
  const groups = groupPlayerRankings(ranking.data ?? [])

  return <section className="space-y-3" aria-labelledby="player-ranking-title">
    <h2 id="player-ranking-title" className="text-lg font-semibold leading-6">Ranking por club</h2>
    {ranking.isError || (needsCategories && categories.isError) ? <div className="grid gap-2">
      <Banner tone="error" title="No pudimos cargar el ranking" />
      <Button type="button" variant="secondary" onClick={() => {
        if (ranking.isError) void ranking.refetch()
        if (categories.isError) void categories.refetch()
      }}>Reintentar</Button>
    </div>
      : ranking.isPending || (needsCategories && categories.isPending)
        ? <p role="status" className="text-sm text-[#605e64]">Cargando ranking…</p>
        : !groups.length ? <RankingEmpty>Todavía no hay puntos de ranking</RankingEmpty>
          : groups.map(([key, group]) => <section key={key} className="space-y-2 rounded-xl bg-[#e7e7e8] p-4">
            <h3 className="break-words text-base font-semibold leading-6">{group.clubName} · {group.year}</h3>
            <ul className="space-y-2 text-sm font-medium leading-5">
              {group.rows.map(row => <li key={row.gender + ':' + row.categoryId}>
                {axisLabel(row, categories.data ?? [])} · Puesto {row.position} · {row.points} {row.points === 1 ? 'punto' : 'puntos'}
              </li>)}
            </ul>
          </section>)}
  </section>
}
