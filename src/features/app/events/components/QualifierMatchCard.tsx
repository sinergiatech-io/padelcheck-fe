import { CalendarDays, Clock, MapPin } from 'lucide-react'
import type { FixtureMatch } from '@/features/club/events/match-fixture'
import { qualifierMatch } from '../category-qualifier'

function TeamNames({ names, winner, away = false }: { names: string[]; winner: boolean; away?: boolean }) {
  return (
    <div className={`flex min-w-0 flex-1 ${away ? 'justify-end' : ''} ${winner ? 'text-[#8f9328]' : 'text-dark-900'}`}>
      <div className="min-w-0">
        {names.map((name, index) => <p key={index} className="break-words text-body-sm font-semibold leading-5">{name}</p>)}
      </div>
    </div>
  )
}

export function QualifierMatchCard({ match, guest }: { match: FixtureMatch; guest?: boolean }) {
  const card = qualifierMatch(match)
  return (
    <div className="rounded-2xl border border-[#e7e7e8] bg-surface px-6 pb-6 pt-4">
      <div className="flex items-start gap-2">
        <TeamNames names={card.home} winner={card.homeWon} />
        <div className="max-w-[42%] text-center text-dark-900">
          <p className="text-caption">vs</p>
          {card.score && <p className="mt-1 text-body-sm font-semibold">{card.score}</p>}
          <p className={match.status === 'FINISHED' && card.score ? 'sr-only' : 'mt-1 text-caption'}>{card.status}</p>
        </div>
        <TeamNames names={card.away} winner={card.awayWon} away />
      </div>
      <div className="mt-6 space-y-2 text-body-sm text-[#6b7280]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
          <p className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
            {card.schedule?.date ?? (guest ? 'Horario a confirmar' : 'A confirmar por el club')}
          </p>
          {card.schedule && (
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0" aria-hidden />
              {card.schedule.time}
            </p>
          )}
        </div>
        {card.location && (
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden />
            {card.location}
          </p>
        )}
      </div>
    </div>
  )
}
