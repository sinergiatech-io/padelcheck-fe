import { bracketPairNames, scheduleLabel, type FixtureMatch, type QualifierPairs } from '@/features/club/events/match-fixture'
import { categoryMatchStatus } from './category-matches'

export function bracketMatchCard(match: FixtureMatch, qualifiers?: QualifierPairs) {
  const schedule = match.scheduledStartAt ? scheduleLabel(match.scheduledStartAt) : null
  const location = [match.venue?.name, match.court?.name].filter(Boolean).join(' - ')
  const status = !schedule || ['IN_PROGRESS', 'WALKOVER', 'CANCELLED', 'SUSPENDED'].includes(match.status)
    ? categoryMatchStatus[match.status].label
    : null

  const rows = (['home', 'away'] as const).map(side => {
    const pair = side === 'home' ? match.homePair : match.awayPair
    return {
      side,
      names: bracketPairNames(match, side, qualifiers),
      winner: !!pair && match.result?.winnerPairId === pair.id,
      scores: Array.from({ length: 3 }, (_, index) => {
        const set = match.result?.sets[index]
        const home = set?.homeGames ?? set?.homeTiebreak
        const away = set?.awayGames ?? set?.awayTiebreak
        const [score, opponent] = side === 'home' ? [home, away] : [away, home]
        return { score, won: score != null && opponent != null && score > opponent }
      }),
    }
  })

  return { rows, schedule, location, status }
}
