import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { SectionLoading } from '@/components/ui/loading-spinner'
import { CategoryPicker } from '@/features/app/events/components/CategorySelector'
import { BracketPairSlot } from '@/features/app/events/components/BracketPairSlot'
import { CategoryTabBar } from '@/features/app/events/components/CategoryTabs'
import { CATEGORY_TAB_LABELS } from '@/features/app/events/category-routes'
import type { CategoryTab } from '@/features/app/events/types'
import ball from '@/assets/club-events/fixture-ball.svg'
import ballBlack from '@/assets/club-events/fixture-ball-black.svg'
import bracket from '@/assets/club-events/fixture-bracket.svg'
import bracketOn from '@/assets/club-events/fixture-bracket-on.svg'
import calendar from '@/assets/club-events/fixture-calendar.svg'
import chevron from '@/assets/club-events/fixture-chevron.svg'
import clock from '@/assets/club-events/fixture-clock.svg'
import court from '@/assets/club-events/fixture-court.svg'
import courtOff from '@/assets/club-events/fixture-court-off.svg'
import pin from '@/assets/club-events/fixture-pin.svg'
import players from '@/assets/club-events/fixture-players.svg'
import table from '@/assets/club-events/fixture-table.svg'
import tableOn from '@/assets/club-events/fixture-table-on.svg'
import trophy from '@/assets/club-events/fixture-trophy.svg'
import { Retry, Shell } from './EventShell'
import type { ClubEventDetail } from './event-model'
import { savedTitle } from './division-model'
import {
  actionLabel, actionsFor, bracketLayout, bracketPairSlot, completedZoneQualifiers, fixtureReadDenied, pairLabel, pairNames, roundsFor, scheduleLabel,
  standingsColumns, standingValues, zoneHasStarted, type FixtureMatch, type MatchOperation, type QualifierPairs,
} from './match-fixture'
import { MatchDialog } from './MatchDialog'
import { PairSwapDialog } from './PairSwapDialog'
import { useClubFixture } from './use-club-fixture'
import { ClubCategoryEntries } from './DivisionRegistration'

const tabs = [
  ['partidos', courtOff, court], ['inscripciones', players, players], ['clasificatoria', table, tableOn], ['cuadros', bracket, bracketOn],
] as const

const unavailable = {
  partidos: 'Los partidos todavía no se publicaron.',
  clasificatoria: 'Las zonas todavía no están disponibles.',
  cuadros: 'Los cruces todavía no están disponibles.',
}

type MatchCardProps = {
  match: FixtureMatch
  phase?: string
  compact?: boolean
  qualifiers?: QualifierPairs
  open: boolean
  canWrite: boolean
  manual: boolean
  show: (operation: MatchOperation) => void
}

export function DivisionFixture({ clubId, event, divisionId, initiallyUnscheduled, targetMatchId, inactive, mobile }: {
  clubId: string; event: ClubEventDetail; divisionId: string; initiallyUnscheduled: boolean; targetMatchId?: string; inactive: boolean; mobile: boolean
}) {
  const navigate = useNavigate()
  const [tab, setTab] = useState<CategoryTab>(mobile && !initiallyUnscheduled && !targetMatchId ? 'inscripciones' : 'partidos')
  const registrations = tab === 'inscripciones'
  const generated = event.status === 'IN_PROGRESS' || event.status === 'FINISHED'
  const data = useClubFixture(clubId, event, divisionId, !registrations && (generated || !mobile), tab === 'cuadros')
  const base = '/club/events/' + event.id
  const divisions = data.denied ? [] : (data.divisions.data ?? []).filter(item =>
    mobile ? item.status !== 'CANCELLED' || item.id === divisionId : item.status === 'IN_PROGRESS' || item.status === 'FINISHED')
  const division = divisions.find(item => item.id === divisionId)
  const [onlyUnscheduled, setOnlyUnscheduled] = useState(initiallyUnscheduled)
  const [swapping, setSwapping] = useState(false)
  const [swapSaved, setSwapSaved] = useState(false)
  const unscheduled = data.matches.filter(match => match.status === 'UNSCHEDULED')
  const visible = onlyUnscheduled && (initiallyUnscheduled || unscheduled.length) ? unscheduled : data.matches
  const rounds = roundsFor(data.matches)
  const layout = tab === 'cuadros' ? bracketLayout(rounds) : null
  const standingsByZone = data.standings.isSuccess ? data.standings.data : undefined
  const qualifiers = layout && standingsByZone ? completedZoneQualifiers(data.zones.map(zone => ({
    number: zone.number, matches: zone.matches, standings: standingsByZone[zone.id],
  }))) : undefined
  const roundsByNumber = new Map(rounds.map(round => [round.number, round.name]))
  const zonesById = new Map(data.zones.map(zone => [zone.id, zone.name]))
  const card = {
    canWrite: !inactive && !!division && division.status !== 'CANCELLED' && event.status !== 'CANCELLED',
    open: event.status === 'IN_PROGRESS' && division?.status === 'IN_PROGRESS',
    manual: event.schedulingMode === 'MANUAL',
    show: data.show,
  }
  const denied = data.denied || fixtureReadDenied(data.standings.error)
  const categoryLoading = mobile && data.divisions.isPending
  const { state: navigationState } = useLocation()
  const navigationType = useNavigationType()
  const arrivedFromAgenda = navigationType === 'PUSH' && navigationState?.fromClubAgenda === true
  const focused = useRef(false)
  const arrivalRing = useRef<HTMLSpanElement>(null)
  const target = useRef<HTMLDivElement>(null)
  const targetAvailable = !!targetMatchId && visible.some(match => match.id === targetMatchId)
  useEffect(() => {
    if (tab !== 'partidos' || categoryLoading || denied || !targetAvailable || focused.current || !target.current) return
    focused.current = true
    target.current.focus({ preventScroll: true })
    target.current.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    if (arrivedFromAgenda && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      arrivalRing.current?.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' })
    }
  }, [arrivedFromAgenda, categoryLoading, denied, tab, targetAvailable])
  const playedZones = data.zones.filter(zone => zone.matches.some(zoneHasStarted))
  const availableZones = data.zones.filter(zone => zone.pairs.size > 0 && !playedZones.includes(zone))
  const knockoutResolved = data.matches.some(match => match.stageType === 'ELIMINATION' && (match.homePair || match.awayPair))
  let swapBlocked = null
  if (inactive) swapBlocked = 'El club está inactivo.'
  else if (!card.open) swapBlocked = 'El evento o la categoría está cerrado.'
  else if (knockoutResolved) swapBlocked = 'El cuadro eliminatorio ya tiene parejas asignadas.'
  else if (availableZones.length < 2) swapBlocked = 'Se necesitan dos zonas sin partidos en curso, resultados ni walkovers.'

  return <Shell title={event.name} back={() => navigate(base)} fixture categoryTabs={mobile && <div className="bg-surface">
    {division && <CategoryPicker categoryId={divisionId}
      options={divisions.map(item => ({ id: item.id, name: savedTitle(item) }))}
      onSelect={id => {
        if (id !== divisionId) navigate(base + '/divisions/' + id + (generated ? '/matches' : ''), { replace: true })
      }} />}
    <CategoryTabBar activeTab={tab} onSelect={setTab} />
  </div>}>
    {!mobile && <><section className="mb-4 mt-2">
      <h2 className="text-xl font-bold leading-7">{division ? savedTitle(division) : 'Fixture'}</h2>
      <p className="my-2 text-sm font-medium text-[#687284]">{event.name}</p>
      {division && <label className="relative mt-3 flex min-h-[46px] w-full max-w-[262px] items-center rounded-2xl border border-[#e0e0e0]">
        <img className="pointer-events-none absolute left-4" src={trophy} alt="" />
        <select aria-label="Categoría" value={divisionId} onChange={e => navigate(base + '/divisions/' + e.target.value + '/matches')}
          className="w-full appearance-none rounded-2xl bg-transparent py-2.5 pl-12 pr-10 text-[#687284]">
          {divisions.map(item => <option key={item.id} value={item.id}>{savedTitle(item)}</option>)}
        </select>
        <img className="pointer-events-none absolute right-3" src={chevron} alt="" />
      </label>}
    </section>
    <nav aria-label="Pestañas de la categoría" className="-mx-4 flex overflow-x-auto border-b border-[#dedde0] [scrollbar-width:none]">
      {tabs.map(([id, icon, activeIcon]) => {
        const label = CATEGORY_TAB_LABELS[id]
        const css = 'flex min-h-14 shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-2 text-sm font-medium '
          + (tab === id ? 'border-[#c9cf38] bg-[#f8f8e9] text-[#787d10]' : 'border-transparent text-[#605e64]')
        return id === 'inscripciones'
          ? <Link key={id} className={css} to={base + '/divisions/' + divisionId}><img src={icon} alt="" />{label}</Link>
          : <button key={id} type="button" className={css} aria-pressed={tab === id} onClick={() => setTab(id)}>
            <img src={tab === id ? activeIcon : icon} alt="" />{label}
          </button>
      })}
    </nav></>}
    {categoryLoading && !denied && <SectionLoading label="Cargando categoría…" />}
    {mobile && data.divisions.isError && !denied &&
      <Retry retry={() => void data.divisions.refetch()}>No pudimos cargar la categoría.</Retry>}
    {mobile && data.divisions.isSuccess && !division && !denied && <p role="alert">No encontramos la categoría.</p>}
    {denied ? <p role="alert">No tenés permiso para consultar {tab === 'clasificatoria' ? 'las zonas' : tab === 'cuadros' ? 'los cruces' : 'esta categoría'}.</p>
      : registrations ? division && <ClubCategoryEntries clubId={clubId} event={event} division={division} inactive={inactive} />
      : mobile && !generated ? division &&
        <p className="rounded-2xl border border-divider bg-surface p-4 text-sm text-[#605e64]">{unavailable[tab]}</p>
      : <>
      {!categoryLoading && data.fixture.isPending && <SectionLoading label={`Cargando ${CATEGORY_TAB_LABELS[tab].toLowerCase()}…`} />}
      {(data.fixture.isError || data.divisions.isError) &&
        <Retry retry={() => void data.refresh()}>No pudimos cargar {tab === 'clasificatoria' ? 'las zonas' : tab === 'cuadros' ? 'los cruces' : 'el fixture'}.</Retry>}
      {tab === 'partidos' && data.fixture.isSuccess && data.matches.length === 0 && <p className="text-sm text-[#605e64]">Todavía no hay partidos.</p>}
      {tab === 'partidos' && data.matches.length > 0 && <section className="space-y-2">
        <h3 className="font-semibold">Partidos</h3>
        {unscheduled.length > 0 && <div className="flex flex-wrap gap-2" aria-label="Filtrar partidos">
          {([false, true] as const).map(filter => <Button key={String(filter)} aria-pressed={onlyUnscheduled === filter}
            variant={onlyUnscheduled === filter ? 'primary' : 'secondary'}
            className={'h-10 rounded-lg border-0 px-6 font-medium ' + (onlyUnscheduled === filter ? '' : 'bg-[#e7e7e8] text-[#48474e]')}
            onClick={() => setOnlyUnscheduled(filter)}>
            {filter ? 'Sin programar (' + unscheduled.length + ')' : 'Todos (' + data.matches.length + ')'}
          </Button>)}
        </div>}
        {visible.map(match => {
          const matchCard = <MatchCard key={match.id} match={match} {...card}
            phase={match.zoneId ? 'Fase de grupos · ' + (zonesById.get(match.zoneId) ?? 'Zona')
              : roundsByNumber.get(match.roundNumber ?? 0)} />
          return match.id === targetMatchId ? <div key={match.id} ref={target} tabIndex={-1} role="group"
            aria-label="Partido de la agenda" className="relative scroll-mt-6 rounded-lg ring-2 ring-primary-700 focus:outline-none">
            {matchCard}
            <span ref={arrivalRing} aria-hidden="true" data-agenda-arrival
              className="pointer-events-none absolute -inset-1 rounded-[inherit] border-2 border-primary-500 opacity-0 motion-reduce:hidden" />
          </div> : matchCard
        })}
        {targetMatchId && !targetAvailable && data.fixture.isSuccess && !onlyUnscheduled &&
          <p role="status" className="text-sm text-[#605e64]">El partido de la agenda ya no está disponible en esta categoría.</p>}
        {visible.length === 0 && <div className="space-y-3 rounded-2xl border border-[#e7e7e8] p-4">
          <p>Todos los partidos tienen horario o resultado.</p>
          <Button asChild variant="secondary"><Link to={base}>Volver al evento</Link></Button>
        </div>}
      </section>}
      {tab === 'clasificatoria' && <>
        {!categoryLoading && !data.fixture.isPending && data.zones.length > 0 && data.standings.isPending &&
          <SectionLoading label="Cargando zonas…" />}
        {data.standings.isError && <Retry retry={() => void data.refresh()}>No pudimos actualizar las zonas.</Retry>}
        {data.fixture.isSuccess && data.zones.length === 0 && <p>{unavailable.clasificatoria}</p>}
        {division && data.fixture.isSuccess && data.zones.length > 0 && <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" className="min-h-10 rounded-lg" disabled={!!swapBlocked || data.busy}
            aria-describedby={swapBlocked ? 'pair-swap-blocked' : undefined}
            onClick={() => { setSwapSaved(false); setSwapping(true) }}>Intercambiar parejas</Button>
          {swapBlocked && <p id="pair-swap-blocked" className="text-sm text-[#605e64]">{swapBlocked}</p>}
          {swapSaved && <p role="status" className="text-sm text-[#605e64]">Parejas intercambiadas.</p>}
        </div>}
        {data.zones.map(zone => <section key={zone.id} className="overflow-hidden rounded-2xl border border-[#e0e0e0]">
          <h3 className="flex items-center gap-3 bg-[#f6f7f8] px-4 py-3 text-sm font-semibold"><img src={trophy} alt="" />{zone.name}</h3>
          {data.standings.data?.[zone.id] && <table className="w-full table-fixed text-center text-sm">
            <thead className="bg-[#f8f8e9] font-medium text-[#74790e]"><tr>
              <th scope="col" className="w-[39%] py-3 pl-4 text-left font-medium">Pareja</th>
              {standingsColumns.map(column => <th key={column} scope="col" className="font-medium">{column}</th>)}
            </tr></thead>
            <tbody>{data.standings.data[zone.id].map(row => <tr key={row.pairId} className="h-[76px] border-b border-[#e7e7e8] even:bg-[#fcfcfc]">
              <th scope="row" className="break-words pl-4 text-left text-xs font-medium">{pairLabel(zone.pairs.get(row.pairId) ?? null)}</th>
              {standingValues(row).map((value, index) => <td key={standingsColumns[index]}>{value}</td>)}
            </tr>)}</tbody>
          </table>}
          {zone.matches.map(match => <MatchCard key={match.id} match={match} {...card} />)}
        </section>)}
      </>}
      {tab === 'cuadros' && <>
        {data.fixture.isSuccess && rounds.length === 0 && <p>{unavailable.cuadros}</p>}
        {layout && layout.rounds.length > 0 && <div className="overflow-x-auto bg-[#f8f8e9]" role="region" tabIndex={0} aria-label="Rondas de cruces">
          <div className="flex w-max gap-10 px-6 pb-6 pt-7">
            {layout.rounds.map(round => <section key={round.number} className="w-72 shrink-0">
              <h3 className="mb-6 text-center font-semibold text-[#787d10]">{round.name}</h3>
              <div className="relative" style={{ height: layout.height }}>
                {round.matches.map(({ match, top }) => <div key={match.id} className="absolute inset-x-0" style={{ top }}>
                  <MatchCard match={match} {...card} compact qualifiers={qualifiers} />
                </div>)}
                {round.connectors.length > 0 && <svg aria-hidden width={40} height={layout.height} className="pointer-events-none absolute left-full top-0" fill="none">
                  {round.connectors.map(path => <path key={path} d={path} stroke="#676767" />)}
                </svg>}
              </div>
            </section>)}
          </div>
        </div>}
      </>}
    </>}
    {data.operation && !denied && <MatchDialog clubId={clubId} event={event} operation={data.operation} mode={division?.thirdSetMode ?? 'NORMAL_SET'}
      busy={data.busy} error={data.error} save={data.save} close={() => data.show(null)} />}
    {swapping && !denied && <PairSwapDialog zones={availableZones} unavailableZones={playedZones.map(zone => zone.name)} blocked={swapBlocked}
      busy={data.busy} save={data.swapPairs} close={saved => { setSwapping(false); setSwapSaved(!!saved) }} />}
  </Shell>
}

function MatchCard({ match, phase, compact, qualifiers, open, canWrite, manual, show }: MatchCardProps) {
  const actions = actionsFor(match, canWrite, open, manual)
  const [primary, ...secondary] = actions
  const when = match.scheduledStartAt ? scheduleLabel(match.scheduledStartAt) : null
  const result = match.result
  const location = [match.venue?.name, match.court?.name].filter(Boolean).join(' - ')
  const participants = [match.homePair, match.awayPair]
  const assign = primary === 'schedule' && !when
  const loadScheduled = primary === 'result' && !result && !!when
  return <article className={compact ? 'overflow-hidden rounded-2xl border border-[#676767] bg-white text-sm'
    : phase ? 'rounded-lg border border-[#e7e7e8] bg-white py-3 pl-[15px] pr-2' : 'border-b border-[#e7e7e8] bg-white py-3 pl-4 pr-2 last:border-b-0'}>
    {phase && <p className="mb-2 text-xs font-medium text-[#687284]">{phase}</p>}
    {compact ? participants.map((pair, index) => <div key={index} className="flex h-14 border-b border-[#929195]">
      <BracketPairSlot {...bracketPairSlot(match, index === 0 ? 'home' : 'away', qualifiers)} ready={qualifiers !== undefined}
        className={'px-2 py-1.5 font-medium ' + (result && result.winnerPairId === pair?.id ? 'text-[#787d10]' : '')} />
      {[0, 1, 2].map(setIndex => {
        const set = result?.sets[setIndex]
        const score = index === 0 ? set?.homeGames ?? set?.homeTiebreak : set?.awayGames ?? set?.awayTiebreak
        return <span className="flex w-7 shrink-0 items-center justify-center border-l border-[#929195]" key={setIndex}>{score ?? '–'}</span>
      })}
    </div>) : <div className="grid grid-cols-[1fr_auto_1fr] gap-3 px-4 text-sm font-semibold">
      <div className={result && result.winnerPairId === match.homePair?.id ? 'text-[#787d10]' : ''}>
        {pairNames(match.homePair).map((name, index) => <p key={index}>{name}</p>)}
      </div>
      <span className="text-center text-xs font-normal text-[#605e64]">vs</span>
      <div className={'justify-self-end ' + (result && result.winnerPairId === match.awayPair?.id ? 'text-[#787d10]' : '')}>
        {pairNames(match.awayPair).map((name, index) => <p key={index}>{name}</p>)}
      </div>
    </div>}
    {!compact && result && <p className="mt-1 text-center text-sm font-semibold">
      {result.sets.map(set => (set.homeGames ?? set.homeTiebreak) + '–' + (set.awayGames ?? set.awayTiebreak)).join(' · ')}
    </p>}
    <div className={'mt-3 flex gap-2 text-sm ' + (assign ? 'flex-col' : 'items-center justify-between ' +
      (loadScheduled ? '' : 'flex-wrap ')) + (compact ? ' mx-2 mb-2' : '')}>
      <div className="min-w-0 space-y-1 text-[#687284]">
        {when ? <div className="flex flex-wrap gap-x-2 gap-y-1">
          <span className="flex items-center gap-2"><img src={calendar} alt="" />{when.date}</span>
          <span className="flex items-center gap-2"><img src={clock} alt="" />{when.time}</span>
        </div> : <p>{!result && match.status === 'UNSCHEDULED' ? 'A confirmar' : 'Sin horario'}</p>}
        {location && <p className="flex items-center gap-2"><img src={pin} alt="" /><span className="min-w-0 break-words">{location}</span></p>}
        {(match.status === 'WALKOVER' || result?.status === 'RESULT_CORRECTED') &&
          <p className="font-medium text-[#646719]">{[match.status === 'WALKOVER' && 'Walkover', result?.status === 'RESULT_CORRECTED' && 'Corregido'].filter(Boolean).join(' · ')}</p>}
        {match.status === 'CANCELLED' && <p>Cancelado</p>}
        {match.status === 'IN_PROGRESS' && <p>En curso</p>}
        {match.status === 'SUSPENDED' && <p>Suspendido</p>}
      </div>
      {primary && <Button type="button" variant={primary === 'view' ? 'ghost' : 'primary'}
        className={'h-10 shrink-0 rounded-lg px-2 font-medium ' + (assign ? 'self-center' : 'ml-auto')}
        aria-label={actionLabel(primary, match) + ', partido ' + match.matchNumber}
        onClick={() => show({ match, kind: primary })}>
        {(primary === 'schedule' || primary === 'result') && <img src={compact ? ballBlack : ball} alt="" />}
        {compact && primary === 'result' && !result ? null : actionLabel(primary, match)}
      </Button>}
    </div>
    {secondary.length > 0 && <div className="flex flex-wrap gap-x-3 px-2">{secondary.map(kind =>
      <button key={kind} type="button" className={'min-h-11 px-1 text-sm font-medium ' + (kind === 'walkover' ? 'text-[#a74610]' : 'text-[#646719]')}
        onClick={() => show({ match, kind })}>{actionLabel(kind, match)}</button>)}</div>}
  </article>
}
