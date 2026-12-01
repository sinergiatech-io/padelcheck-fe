import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Retry, Shell } from './EventShell'
import type { ClubEventDetail } from './event-model'
import { savedTitle } from './division-model'
import { matchSlot, matchStatus, pairLabel } from './tournament-generation'
import { useDivisions } from './use-divisions'
import { useDivisionFixture } from './use-tournament-generation'

export function DivisionFixture({ clubId, event, divisionId, initiallyUnscheduled }: {
  clubId: string; event: ClubEventDetail; divisionId: string; initiallyUnscheduled: boolean
}) {
  const navigate = useNavigate()
  const divisions = useDivisions(clubId, event.id)
  const division = divisions.data?.find(item => item.id === divisionId)
  const fixture = useDivisionFixture(clubId, event.id, divisionId)
  const [onlyUnscheduled, setOnlyUnscheduled] = useState(initiallyUnscheduled)
  const matches = fixture.data ?? []
  const unscheduled = matches.filter(match => match.status === 'UNSCHEDULED')
  const visible = onlyUnscheduled && unscheduled.length > 0 ? unscheduled : matches

  return <Shell title={division ? savedTitle(division) : 'Fixture'} back={() => navigate('/club/events/' + event.id)}>
    <h2 className="text-lg font-semibold">Partidos</h2>
    {fixture.isPending && <p role="status">Cargando partidos…</p>}
    {fixture.isError && <Retry retry={() => void fixture.refetch()}>No pudimos cargar los partidos.</Retry>}
    {fixture.isSuccess && matches.length === 0 && <p>Todavía no hay partidos.</p>}
    {unscheduled.length > 0 && <Button variant="secondary" aria-pressed={onlyUnscheduled}
      className={onlyUnscheduled ? 'self-start bg-[#eef0c1]' : 'self-start'}
      onClick={() => setOnlyUnscheduled(value => !value)}>Sin programar ({unscheduled.length})</Button>}
    {visible.map(match => <article key={match.id} className="flex flex-col gap-1 rounded-2xl border border-[#e7e7e8] bg-white p-4">
      <p className="text-xs text-[#605e64]">{match.stageType === 'GROUP_STAGE' ? 'Zona ' + match.zoneNumber : 'Cuadro · Ronda ' + match.roundNumber} · Partido {match.matchNumber}</p>
      <h3 className="font-semibold">{pairLabel(match.homePair)} <span className="font-normal">vs.</span> {pairLabel(match.awayPair)}</h3>
      {match.result && match.result.sets.length > 0 && <p>{match.result.sets.map(set => set.homeGames + '–' + set.awayGames).join(' · ')}</p>}
      <p className="text-sm text-[#605e64]">{matchStatus[match.status]}{match.scheduledStartAt &&
        ' · ' + [matchSlot(match.scheduledStartAt), match.venue?.name, match.court?.name].filter(Boolean).join(' · ')}</p>
    </article>)}
  </Shell>
}
