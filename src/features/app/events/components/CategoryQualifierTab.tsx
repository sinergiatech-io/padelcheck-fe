import { Button } from '@/components/ui/button'
import { TrophyOutlineIcon } from '@/components/icons/TrophyIcon'
import { matchAccessDenied } from '../api/category-matches.api'
import type { QualifierZone, useCategoryQualifier } from '../api/category-qualifier.api'
import { accessError } from '../api/events.api'
import { CATEGORY_TAB_LABELS } from '../category-routes'
import { QualifierMatchCard } from './QualifierMatchCard'
import { QualifierStandingsTable } from './QualifierStandingsTable'

export function QualifierZoneSection({ zone, guest }: { zone: QualifierZone; guest?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-2xl border border-[#e7e7e8] bg-surface">
        <div className="flex min-h-12 items-center gap-3 border-b border-[#e5e5e5] bg-[#f9fafb] px-4 py-3">
          <TrophyOutlineIcon size={20} color="#C9CF38" />
          <h3 className="text-body-sm font-semibold text-dark-900">
            Zona {zone.zoneNumber <= 26 ? String.fromCharCode(64 + zone.zoneNumber) : zone.zoneNumber}
          </h3>
        </div>
        <QualifierStandingsTable rows={zone.standings} />
      </div>
      {zone.matches.map((match) => (
        <QualifierMatchCard key={match.id} match={match} guest={guest} />
      ))}
    </div>
  )
}

export function CategoryQualifierTab({ query, published, detailError, onRetry, guest }: {
  query: ReturnType<typeof useCategoryQualifier>
  published: boolean
  detailError: unknown
  onRetry: () => void
  guest?: boolean
}) {
  const error = matchAccessDenied(detailError) ? detailError : (published ? query.error : null) ?? detailError
  const denied = matchAccessDenied(error)
  const zones = published && !denied ? query.data ?? [] : []
  const loading = published && query.isPending && !error
  const message = accessError(error) ?? (denied ? 'No podés consultar las zonas.'
    : error ? 'No pudimos actualizar las zonas.'
    : loading ? 'Cargando zonas…'
    : 'Las zonas todavía no están disponibles.')

  return (
    <section aria-label={CATEGORY_TAB_LABELS.clasificatoria} className="flex flex-col gap-2">
      {(Boolean(error) || zones.length === 0) && (
        <div className="rounded-2xl border border-[#e7e7e8] bg-surface p-4">
          <p role="status" className="text-body-sm text-[#605e64]">{message}</p>
          {Boolean(error) && !denied && (
            <Button className="mt-2" variant="secondary" disabled={query.isFetching} onClick={onRetry}>Reintentar</Button>
          )}
        </div>
      )}
      {zones.map((zone) => (
        <QualifierZoneSection key={zone.id} zone={zone} guest={guest} />
      ))}
    </section>
  )
}
