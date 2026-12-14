const assert = require('node:assert/strict')
const { test } = require('node:test')
const {
  actionsFor, bracketLayout, bracketPairNames, bracketPairSlot, completedZoneQualifiers, correctionExpired, hasPendingQualifierLabels,
  initialScores, resultScores, roundsFor, scheduleFields, scheduleInstant,
} = require(process.env.MATCH_FIXTURE_TEST_MODULE)

const homePair = { id: 'home' }
const awayPair = { id: 'away' }
const game = (homeGames, awayGames, homeTiebreak = null, awayTiebreak = null) =>
  ({ homeGames, awayGames, homeTiebreak, awayTiebreak })
const draft = (home = '', away = '', homeTiebreak = '', awayTiebreak = '') =>
  ({ home, away, homeTiebreak, awayTiebreak })

test('sets preserve score orientation and represent the deciding super tie-break as points only', () => {
  const scores = [draft('7', '6', '8', '6'), draft('4', '6'), draft('8', '10')]
  const sets = resultScores(scores, 'SUPER_TIEBREAK')
  assert.deepEqual(sets, [game(7, 6, 8, 6), game(4, 6), game(null, null, 8, 10)])
  assert.deepEqual(initialScores({ result: { sets } }, 'SUPER_TIEBREAK'), scores)
  assert.deepEqual(resultScores([draft('6', '4'), draft('6', '1'), draft()], 'NORMAL_SET'),
    [game(6, 4), game(6, 1)])
  assert.deepEqual(resultScores([draft('6', '4'), draft('4', '6'), draft('6', '2')], 'NORMAL_SET'),
    [game(6, 4), game(4, 6), game(6, 2)])
  assert.equal(resultScores([draft('7', '6', '7'), draft('6', '0'), draft()], 'NORMAL_SET'), null)
})

test('correction keeps the result type and includes the exact end of the 24-hour window', () => {
  const finishedAt = new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString()
  const match = { homePair, awayPair, finishedAt, status: 'WALKOVER', result: { type: 'WALKOVER' } }
  const end = Date.parse(finishedAt) + 24 * 60 * 60 * 1000
  assert.equal(correctionExpired(match, end), false)
  assert.equal(correctionExpired(match, end + 1), true)
  assert.deepEqual(actionsFor(match, true, false, false), ['walkover'])
  assert.deepEqual(actionsFor(match, false, false, false), ['view'])
  assert.deepEqual(actionsFor({ status: 'UNSCHEDULED', homePair, awayPair }, true, true, true),
    ['schedule', 'result', 'walkover'])
  assert.deepEqual(actionsFor({ status: 'UNSCHEDULED', homePair }, true, true, false), [])
})

test('schedule uses the event timezone and rejects invalid calendar dates', () => {
  assert.equal(scheduleInstant('2026-12-02', '22:15'), '2026-12-03T01:15:00.000Z')
  assert.deepEqual(scheduleFields('2026-12-03T01:15:00Z'), { date: '2026-12-02', time: '22:15' })
  assert.equal(scheduleInstant('2026-02-31', '10:00'), null)
})

test('first-round bracket uses the persisted qualifier for each pending side', () => {
  const match = { stageType: 'ELIMINATION', roundNumber: 1, homePair: null, awayPair: null,
    homeQualifierLabel: '1A', awayQualifierLabel: '2B' }
  assert.deepEqual(bracketPairNames(match, 'home'), ['1A'])
  assert.deepEqual(bracketPairNames(match, 'away'), ['2B'])
  const pair = { player1: { firstName: 'Nombre reservado', lastName: '' },
    player2: { firstName: 'Mati', lastName: '' } }
  assert.deepEqual(bracketPairNames({ ...match, homePair: pair }, 'home'), ['Nombre reservado', 'Mati'])
  assert.deepEqual(bracketPairNames({ ...match, roundNumber: 2 }, 'away'), ['A confirmar'])
  assert.deepEqual(bracketPairNames({ ...match, awayQualifierLabel: undefined }, 'away'), ['A confirmar'])
})

const makePair = (id, firstName = id, secondName = id + '-2') => ({
  id, player1: { firstName, lastName: '' }, player2: { firstName: secondName, lastName: '' },
})
test('bracket motion receives only a genuine first-round qualifier change', () => {
  const match = { stageType: 'ELIMINATION', roundNumber: 1, homePair: null, awayPair: null,
    homeQualifierLabel: '2D', awayQualifierLabel: '1A' }
  const pair = makePair('d2', 'Carla Paz', 'Lara Ponce')
  const known = new Map([['2D', pair]])
  assert.deepEqual(bracketPairSlot(match, 'home'), { names: ['2D'], placeholder: '2D', qualifierId: null })
  assert.deepEqual(bracketPairSlot(match, 'home', known),
    { names: ['Carla Paz', 'Lara Ponce'], placeholder: null, qualifierId: 'd2' })
  assert.deepEqual(bracketPairSlot({ ...match, homePair: pair, homeQualifierLabel: null }, 'home'),
    bracketPairSlot(match, 'home', known))
  assert.equal(bracketPairSlot({ ...match, homePair: pair, roundNumber: 2 }, 'home').qualifierId, null)
  assert.equal(bracketPairSlot(match, 'away', known).placeholder, '1A')
})

const finished = (homePair, awayPair, status = 'FINISHED', resultStatus = 'RESULT_RECORDED') => ({
  stageType: 'GROUP_STAGE', homePair, awayPair, status, result: { status: resultStatus },
})
const ranked = (...pairs) => pairs.map((pair, index) => ({
  pairId: pair.id, rankPosition: index + 1, qualified: index < pairs.length - 1, played: 2,
}))
const threePairZone = (number, first, second, third) => ({
  number, matches: [finished(first, second), finished(first, third), finished(second, third)],
  standings: ranked(first, second, third),
})
const previewMatch = {
  stageType: 'ELIMINATION', roundNumber: 1, status: 'SCHEDULED',
  homePair: null, awayPair: null, result: null, homeQualifierLabel: '1E', awayQualifierLabel: '2D',
}

test('each completed zone shows its public names immediately without advancing or enabling a match', () => {
  const e = threePairZone(5, makePair('e1', 'Nombre reservado', 'Alias E'), makePair('e2'), makePair('e3'))
  const d = threePairZone(4, makePair('d1'), makePair('d2'), makePair('d3'))
  const incompleteD = { ...d, matches: [...d.matches.slice(0, 2), { ...d.matches[2], status: 'IN_PROGRESS', result: null }] }
  const partial = completedZoneQualifiers([e, incompleteD])
  assert.deepEqual(bracketPairNames(previewMatch, 'home', partial), ['Nombre reservado', 'Alias E'])
  assert.deepEqual(bracketPairNames(previewMatch, 'away', partial), ['2D'])
  const known = completedZoneQualifiers([e, d])
  assert.deepEqual(bracketPairNames(previewMatch, 'away', known), ['d2', 'd2-2'])
  assert.deepEqual(actionsFor(previewMatch, true, true, true), ['schedule'])
  assert.equal(previewMatch.homePair, null)
  assert.equal(previewMatch.awayPair, null)
  assert.equal(hasPendingQualifierLabels([previewMatch]), true)
  assert.equal(hasPendingQualifierLabels([{ ...previewMatch, roundNumber: 2 }]), false)
  assert.equal(hasPendingQualifierLabels([{ ...previewMatch, homePair: makePair('Official'), awayPair: makePair('Official D') }]), false)
  assert.deepEqual(bracketPairNames({ ...previewMatch, homePair: makePair('Official') }, 'home', known), ['Official', 'Official-2'])
  assert.deepEqual(bracketPairNames({ ...previewMatch, roundNumber: 2 }, 'home', known), ['A confirmar'])
})

test('all four official matches, including a corrected walkover, are required before previewing a four-pair zone', () => {
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(id => makePair(id))
  const firstThree = [finished(a, b), finished(c, d), finished(a, c)]
  const last = finished(b, d, 'WALKOVER', 'RESULT_CORRECTED')
  assert.equal(completedZoneQualifiers([{ number: 27, matches: firstThree, standings: ranked(a, c, b, d) }]).size, 0)
  assert.equal(completedZoneQualifiers([{ number: 27, matches: [...firstThree, { ...last, result: null }], standings: ranked(a, c, b, d) }]).size, 0)
  assert.equal(completedZoneQualifiers([{ number: 27, matches: [...firstThree, last] }]).size, 0)
  const complete = { number: 27, matches: [...firstThree, last], standings: ranked(a, c, b, d) }
  assert.deepEqual([...completedZoneQualifiers([complete]).keys()], ['1AA', '2AA', '3AA'])
  const corrected = { ...complete, standings: ranked(c, a, b, d) }
  assert.deepEqual(bracketPairNames({ ...previewMatch, homeQualifierLabel: '1AA' }, 'home', completedZoneQualifiers([corrected])), ['c', 'c-2'])
})

test('omitted BYEs do not shift a visible match to the wrong branch', () => {
  const match = (roundNumber, matchNumber) => ({ stageType: 'ELIMINATION', roundNumber, matchNumber })
  const rounds = bracketLayout(roundsFor([match(1, 12), match(1, 13), match(2, 14), match(2, 15), match(3, 16)])).rounds
  assert.equal(rounds[0].name, 'Cuartos de final')
  assert.ok(rounds[0].matches.every(item => item.parent === 1))
  assert.ok(rounds[0].connectors.every(connector => connector.endsWith('V692 H40')))
})

test('a playable match beside a BYE connects to its own semifinal in the player bracket', () => {
  const match = (roundNumber, matchNumber) => ({ stageType: 'ELIMINATION', roundNumber, matchNumber })
  const rounds = roundsFor([match(3, 16), match(1, 13), match(2, 15), match(2, 14), match(1, 11)])
  const layout = bracketLayout(rounds, { slotHeight: 188, anchor: 86, connectorWidth: 89, cornerRadius: 16 })
  assert.deepEqual(layout.rounds[0].matches.map(({ top, parent }) => [top, parent]), [[188, 0], [564, 1]])
  assert.deepEqual(layout.rounds[0].connectors, [
    'M0 274 H28.5 Q44.5 274 44.5 258 V180 H89',
    'M0 650 H28.5 Q44.5 650 44.5 634 V556 H89',
  ])
})
