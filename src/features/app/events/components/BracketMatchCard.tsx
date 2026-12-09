import calendar from '@/assets/category-matches/calendar.svg'
import clock from '@/assets/category-matches/clock.svg'
import pin from '@/assets/category-matches/pin.svg'
import type { FixtureMatch, QualifierPairs } from '@/features/club/events/match-fixture'
import { bracketMatchCard } from '../category-bracket'
import { BRACKET_CARD_HEIGHT, BRACKET_CARD_WIDTH, BRACKET_SCORE_ROW_HEIGHT } from './bracket-layout.constants'

export function BracketMatchCard({ match, guest, qualifiers }: { match: FixtureMatch; guest?: boolean; qualifiers?: QualifierPairs }) {
  const { rows, schedule, location, status } = bracketMatchCard(match, qualifiers)
  return (
    <article className="overflow-hidden rounded-2xl border border-[#676767] bg-surface" style={{ width: BRACKET_CARD_WIDTH, height: BRACKET_CARD_HEIGHT }}>
      {rows.map(row => (
        <div key={row.side} className="flex border-b border-[#676767]" style={{ height: BRACKET_SCORE_ROW_HEIGHT }}>
          <div className={`flex min-w-0 flex-1 flex-col justify-center px-2 text-body-sm leading-5 ${row.winner ? 'font-semibold text-[#8f9328]' : 'font-medium text-dark-900'}`}>
            {row.names.map((name, index) => <p key={index} className="truncate" title={name}>{name}</p>)}
          </div>
          {row.scores.map(({ score, won }, index) => (
            <p key={index} className={`grid w-7 shrink-0 place-items-center border-l border-[#676767] text-body-sm text-dark-900 ${won ? 'font-semibold' : 'font-medium'}`}>
              {score ?? '–'}
            </p>
          ))}
        </div>
      ))}
      <div className="grid gap-1 p-2 text-body-sm font-medium leading-5 text-[#676767]">
        <div className="flex items-center gap-2">
          <img src={calendar} alt="" />
          {schedule && (
            <>
              <span>{schedule.date}</span>
              <img src={clock} alt="" />
              <span>{schedule.time}</span>
            </>
          )}
          {guest && !schedule && <span>Horario a confirmar</span>}
          {status && <span className={schedule ? 'text-xs' : undefined}>{status}</span>}
        </div>
        {location && <p className="flex items-center gap-2"><img src={pin} alt="" /><span className="truncate" title={location}>{location}</span></p>}
      </div>
    </article>
  )
}
