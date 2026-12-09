import { Button } from '@/components/ui/button'
import { completedZoneQualifiers } from '@/features/club/events/match-fixture'
import type { QualifierZone } from '../api/category-qualifier.api'
import { matchAccessDenied, type useCategoryMatches } from '../api/category-matches.api'
import { accessError, isEventUnavailable } from '../api/events.api'
import { CATEGORY_TAB_LABELS } from '../category-routes'
import { BRACKET_CARD_INSET, BRACKET_CARD_WIDTH, BRACKET_COLUMN_WIDTH, BRACKET_NEXT_ROUND_INSET } from './bracket-layout.constants'
import { BracketConnector } from './BracketConnector'
import { BracketMatchCard } from './BracketMatchCard'
import { computeBracketLayout } from './compute-bracket-layout'

export function CategoryBracketsTab({ query, published, detailError, onRetry, guest, qualifierZones }: {
  query: ReturnType<typeof useCategoryMatches>
  published: boolean
  detailError: unknown
  onRetry: () => void
  guest?: boolean
  qualifierZones?: QualifierZone[]
}) {
  const error = published ? query.error ?? detailError : detailError
  const denied = matchAccessDenied(error) || isEventUnavailable(detailError)
  const { rounds, height } = computeBracketLayout(published && !error && !denied ? query.data ?? [] : [])
  const loading = published && query.isPending && !error
  const qualifiers = qualifierZones && completedZoneQualifiers(qualifierZones.map(zone => ({
    number: zone.zoneNumber, matches: zone.matches, standings: zone.standings.map(row => row.standing),
  })))
  const message = accessError(error) ?? (denied ? 'No podés consultar los cruces.'
    : error ? 'No pudimos actualizar los cruces.'
    : loading ? 'Cargando cruces…'
    : 'Los cruces todavía no están disponibles.')

  return (
    <section aria-label={CATEGORY_TAB_LABELS.cuadros} className="grid min-w-0 gap-2">
      {(Boolean(error) || !rounds.length) && (
        <div className="rounded-2xl border border-[#e7e7e8] bg-surface p-4">
          <p role="status" className="text-body-sm text-[#605e64]">{message}</p>
          {Boolean(error) && !denied && (
            <Button variant="secondary" className="mt-2" disabled={query.isFetching} onClick={onRetry}>Reintentar</Button>
          )}
        </div>
      )}
      {rounds.length > 0 && (
        <div role="region" aria-label="Rondas de cruces" tabIndex={0} className="-mx-4 overflow-x-auto">
          <div className="relative flex w-max min-w-full bg-surface">
            {rounds.map((round, index) => (
              <div key={round.number} className={index % 2 === 0 ? 'shrink-0 bg-[#f8f8e9]' : 'shrink-0'} style={{ width: BRACKET_COLUMN_WIDTH }}>
                <h2 className="flex h-[76px] items-center justify-center text-body font-semibold text-[#8f9328]">{round.name}</h2>
                <div className="relative" style={{ height }}>
                  {round.matches.map(({ match, top }) => (
                    <div key={match.id} className="absolute" style={{ left: roundInset(index), top }}>
                      <BracketMatchCard match={match} guest={guest} qualifiers={qualifiers} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="pointer-events-none absolute left-0 top-[76px]">
              {rounds.map((round, index) => round.connectors.length > 0 && (
                <BracketConnector key={round.number} paths={round.connectors} height={height}
                  left={index * BRACKET_COLUMN_WIDTH + roundInset(index) + BRACKET_CARD_WIDTH}
                  width={BRACKET_COLUMN_WIDTH - BRACKET_CARD_WIDTH + BRACKET_NEXT_ROUND_INSET - roundInset(index)} />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function roundInset(index: number) {
  return index === 0 ? BRACKET_CARD_INSET : BRACKET_NEXT_ROUND_INSET
}
