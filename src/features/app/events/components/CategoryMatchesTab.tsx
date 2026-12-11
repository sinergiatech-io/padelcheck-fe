import { Skeleton } from '@/components/ui/skeleton'
import type { ReactNode } from 'react'
import calendar from '@/assets/category-matches/calendar.svg'
import cancel from '@/assets/category-matches/cancel.svg'
import clock from '@/assets/category-matches/clock.svg'
import pin from '@/assets/category-matches/pin.svg'
import { accessError } from '../api/events.api'
import { matchAccessDenied, type useCategoryMatches } from '../api/category-matches.api'
import { categoryMatchCards } from '../category-matches'

type Match = ReturnType<typeof categoryMatchCards>[number]

function MatchDetail({ icon, children }: { icon: string; children: ReactNode }) {
  return <span className="inline-flex min-w-0 items-center gap-2"><img src={icon} alt="" className="shrink-0" />{children}</span>
}

function MatchCard({ match, guest }: { match: Match; guest: boolean }) {
  return (
    <li className="overflow-hidden rounded-2xl border border-[#e7e7e8] bg-surface text-sm leading-5 text-[#605e64]">
      <div className="flex min-h-[46px] flex-wrap items-center justify-between gap-x-2 py-2 pl-[22px] pr-3 font-medium text-[#413f46]" style={{ backgroundColor: match.phaseColor }}>
        <span className="font-semibold">{match.phase}</span>
        {match.stage && <span>{match.stage}</span>}
      </div>
      <div className="grid min-h-[92px] content-start gap-2.5 border-y border-[#e7e7e8] px-3 py-2.5">
        {match.rows.map(row => (
          <div key={row.side} className="flex items-start justify-between gap-2 font-semibold">
            <span className={row.winner ? 'text-[#8f9328]' : undefined}>{row.label}</span>
            <div className="flex shrink-0 gap-1 tabular-nums">
              {row.cells.map(({ value, won }, index) => (
                <span key={index} className={`min-w-[29px] rounded px-1 text-center ${won ? 'bg-[#fafaeb] text-[#8f9328]' : 'bg-[#f7f7f7]'}`}>
                  {value ?? '–'}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-2 px-2.5 py-2 font-medium">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          {match.schedule ? (
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <MatchDetail icon={calendar}>{match.schedule.date}</MatchDetail>
              <MatchDetail icon={clock}>{match.schedule.time}</MatchDetail>
            </div>
          ) : <MatchDetail icon={calendar}>{guest ? 'Horario a confirmar' : 'A confirmar por el club'}</MatchDetail>}
          <span className="rounded-[8px] px-2 py-1 text-xs font-normal text-[#120f18]" style={{ backgroundColor: match.status.color }}>{match.status.label}</span>
        </div>
        {match.location && <MatchDetail icon={pin}>{match.location}</MatchDetail>}
      </div>
    </li>
  )
}

export function CategoryMatchesTab({ query, published, detailError, onRetry, guest = false }: {
  query: ReturnType<typeof useCategoryMatches>
  published: boolean
  detailError: unknown
  onRetry: () => void
  guest?: boolean
}) {
  const error = published ? query.error : detailError
  const denied = matchAccessDenied(error)
  const matches = published && !error ? query.data : undefined
  const cards = matches ? categoryMatchCards(matches) : []
  if (published && query.isPending && !error) {
    return (
      <Skeleton role="status" aria-label="Cargando partidos" className="grid gap-3">
        <div className="mb-[-6px] h-5 w-[123px] rounded bg-[#e8e8e8]" />
        {[0, 1, 2].map(index => <div key={index} className="h-[120px] rounded-xl bg-[#e8e8e8]" />)}
      </Skeleton>
    )
  }
  const permission = accessError(error)
  return (
    <section aria-label="Partidos" className="grid gap-1.5">
      {(error || !cards.length) && (
        <div role={error ? 'alert' : undefined} className={`grid justify-items-center gap-0.5 rounded-2xl border border-[#dfdfdf] bg-surface px-3 py-1 text-center ${cards.length ? '' : 'mt-8'}`}>
          <img src={cancel} alt="" />
          <p className="text-sm font-medium leading-5 text-[#605e64]">
            {permission ?? (error ? 'No pudimos cargar los partidos' : published ? 'No hay partidos en esta categoría' : 'Programando partidos')}
          </p>
          {!denied && Boolean(error) && <button type="button" className="rounded px-2 text-xs leading-4 text-[#605e64] underline" disabled={query.isFetching} onClick={onRetry}>Revisá tu conexión e intentá de nuevo</button>}
          {!error && !published && <p className="text-xs leading-4 text-[#8e8c91]">En breve los partidos serán publicados</p>}
        </div>
      )}
      {cards.length > 0 && (
        <>
          <h2 className="text-sm font-semibold leading-5 text-[#605e64]">{guest ? 'Partidos' : 'Partidos de la categoría'}</h2>
          <ul className="grid gap-4">{cards.map(match => <MatchCard key={match.id} match={match} guest={guest} />)}</ul>
        </>
      )}
    </section>
  )
}
