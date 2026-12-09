import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowBackIcon } from '@/components/icons/NavigationIcons'
import { SearchFieldIcon } from '@/components/icons/SearchFieldIcon'
import { LocationOnIcon } from '@/components/icons/TournamentCardIcons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { statusLabels } from '@/features/club/events/event-model'
import { useAuth } from '@/context/AuthContext'
import { RegistrationLocationFields } from '@/features/auth/RegistrationLocationFields'
import { browserPosition } from '@/features/auth/browser-location'
import { useRegistrationLocation } from '@/features/auth/use-registration-location'
import { type ResolvedLocation } from '@/features/auth/registration-location'
import { detectionMessage } from '@/features/app/events/hooks/use-zone-draft'
import { CATEGORY_TAB_LABELS } from '@/features/app/events/category-routes'
import { CategoryTabIcon } from '@/features/app/events/components/CategoryTabIcons'
import { RegistrationPlayerCell } from '@/features/app/events/components/RegistrationList'
import { EventCard } from '@/features/app/events/components/EventCard'
import { CategoryMatchesTab } from '@/features/app/events/components/CategoryMatchesTab'
import { CategoryQualifierTab } from '@/features/app/events/components/CategoryQualifierTab'
import { CategoryBracketsTab } from '@/features/app/events/components/CategoryBracketsTab'
import { useCategoryMatches } from '@/features/app/events/api/category-matches.api'
import { useCategoryQualifier } from '@/features/app/events/api/category-qualifier.api'
import { hasPendingQualifierLabels } from '@/features/club/events/match-fixture'
import { clubPublicPath, playerName, tournamentPath, usePublicDiscovery, usePublicTournament, type PublicDivision, type PublicTournament } from './api'
import { registrationWindowLabel, tournamentCard, profileTournamentGroups, venueName, zoneKey, competitionTabs, type CompetitionTab } from './display'

const panel = 'rounded-2xl border border-[#e7e7e8] bg-white p-4'
const titleClass = 'text-xl font-bold leading-7'

function Screen({ title, subtitle, back, children }: { title: string; subtitle?: string; back: () => void; children: ReactNode }) {
  return <div className="min-h-dvh bg-[#f6f6f6] text-[#120f18]">
    <header className="sticky top-0 z-10 bg-[#120f18] text-white">
      <div className="mx-auto flex min-h-14 max-w-[402px] items-center gap-1 px-4">
        <button type="button" className="grid size-11 shrink-0 place-items-center" aria-label="Volver" onClick={back}><ArrowBackIcon /></button>
        <h1 className={titleClass}>{title}</h1>
      </div>
      {subtitle && <p className="mx-auto max-w-[402px] px-4 pb-8 pt-3 text-xl font-bold">{subtitle}</p>}
    </header>
    <main className="mx-auto flex max-w-[402px] flex-col gap-4 px-4 pb-8 pt-4">{children}</main>
  </div>
}

function Message({ children, retry }: { children: ReactNode; retry?: () => void }) {
  return <div className={panel} role={retry ? 'alert' : 'status'}>
    <p className="text-sm text-[#605e64]">{children}</p>
    {retry && <Button variant="ghost" onClick={retry}>Reintentar</Button>}
  </div>
}

function TournamentCards({ rows }: { rows: PublicTournament[] }) {
  return <div className="grid gap-4">{rows.map(event => <EventCard key={event.id} event={tournamentCard(event)} href={tournamentPath(event.id)} />)}</div>
}

export function ClubTournamentGroups({ rows }: { rows: PublicTournament[] }) {
  return <div className="grid gap-4">{profileTournamentGroups(rows).map(group =>
    <section className="grid gap-3" key={group.status}>
      <h3 className="text-xs text-[#605e64]">{statusLabels[group.status]}</h3>
      <TournamentCards rows={group.rows} />
    </section>
  )}</div>
}

export function PublicEventsPage() {
  const navigate = useNavigate()
  const cache = useQueryClient()
  const [params, setParams] = useSearchParams()
  const [storedZone, setStoredZone] = useState(() => cache.getQueryData<ResolvedLocation>(zoneKey))
  const [choosing, choose] = useState(false)
  const [initialZone] = useState(storedZone)
  const { model, state } = useRegistrationLocation(browserPosition, true, initialZone)
  const zone = storedZone ?? (!choosing ? state.selection ?? undefined : undefined)
  const search = params.get('q')?.slice(0, 100) ?? ''
  const [query, setQuery] = useState(search)
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search), 250)
    return () => clearTimeout(timer)
  }, [search])
  const { active, rows, global, searching } = usePublicDiscovery(zone, query)

  useEffect(() => {
    if (!choosing && !storedZone && state.selection) {
      cache.setQueryData(zoneKey, state.selection)
      setStoredZone(state.selection)
    }
  }, [cache, choosing, state.selection, storedZone])

  function cancelZone() {
    void model.preset(storedZone ?? null)
    choose(false)
  }

  function saveZone() {
    if (!state.selection) return
    cache.setQueryData(zoneKey, state.selection)
    setStoredZone(state.selection)
    choose(false)
  }

  if (choosing) return <Screen title="Elegir zona" back={cancelZone}>
    <Button variant="ghost" onClick={() => void model.detect(true)} disabled={state.mode === 'detecting'}>Detectar mi ubicación</Button>
    {state.problem && <Message>{detectionMessage(state.problem)}</Message>}
    <RegistrationLocationFields model={model} state={state} disabled={false} />
    <Button onClick={saveZone} disabled={!state.selection || state.mode === 'detecting'}>Aplicar zona</Button>
  </Screen>

  return <Screen title="Eventos" back={() => navigate('/login', { replace: true })}>
    <button type="button" onClick={() => choose(true)} className="flex min-h-[53px] items-center gap-2 border-b border-[#e7e7e8] bg-white px-4 text-left text-sm font-semibold">
      <LocationOnIcon size={18} color="#b4ba2f" />
      <span className="flex-1">{zone ? [...new Set([zone.localityName, zone.provinceName])].join(', ') : 'Elegí tu zona'}</span>
      <ChevronRight size={20} className="text-[#605e64]" aria-hidden />
    </button>
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-3"><SearchFieldIcon size={24} color="#605E64" /></span>
      <Input className="h-12 rounded-2xl border-[#b6b5b7] bg-white pl-12 pr-12 shadow-none" aria-label="Buscar torneo o club"
        placeholder="Buscar torneo o club" maxLength={100} value={search} onChange={event =>
          setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })} />
      {search && <button type="button" aria-label="Limpiar búsqueda" className="absolute right-0 top-0 size-12 text-xl"
        onClick={() => setParams({}, { replace: true })}>×</button>}
    </div>
    <h2 className={titleClass}>{search.trim() ? 'Resultados de búsqueda' : 'Torneos en tu zona'}</h2>
    {search.trim() !== query.trim() || (active.isPending && (searching || zone || state.mode === 'detecting')) ? (
      <div className="grid gap-4" role="status" aria-label="Cargando torneos"><div className="h-64 animate-pulse rounded-2xl bg-[#e7e7e8]" /><div className="h-64 animate-pulse rounded-2xl bg-[#e7e7e8]" /></div>
    ) : !searching && !zone ? (
      <section className={panel}><p className="text-sm">Elegí una zona para ver los torneos cercanos.</p><Button variant="ghost" onClick={() => choose(true)}>Elegir zona</Button></section>
    ) : <>
      {active.isError && <Message retry={() => void active.refetch()}>No pudimos cargar los torneos.</Message>}
      {rows?.length ? <TournamentCards rows={rows} /> : active.isSuccess && <Message>
        {searching ? 'No encontramos torneos con ese nombre.' : 'Aún no hay torneos en esta zona.'}
      </Message>}
      {searching && global.hasNextPage && <Button variant="secondary" loading={global.isFetchingNextPage} onClick={() => void global.fetchNextPage()}>Ver más torneos</Button>}
    </>}
  </Screen>
}

function Division({ eventId, division, competition }: { eventId: string; division: PublicDivision; competition: boolean }) {
  const [tab, setTab] = useState<CompetitionTab>(competition ? 'partidos' : 'inscripciones')
  const matches = useCategoryMatches(eventId, division.id, competition && tab === 'partidos', undefined, true)
  const bracket = useCategoryMatches(eventId, division.id, competition && tab === 'cuadros', 'ELIMINATION', true)
  const qualifier = useCategoryQualifier(eventId, division.id, competition
    && (tab === 'clasificatoria' || (tab === 'cuadros' && hasPendingQualifierLabels(bracket.data))), true)
  return <div className="grid gap-3">
    <div className="-mx-4 -mt-4 flex overflow-x-auto border-b border-[#b6b5b7] bg-white" aria-label="Consultar categoría">
      {(competition ? competitionTabs : ['inscripciones'] as const).map(key => <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}
        className={'flex h-[57px] shrink-0 items-center gap-2 px-2 text-sm ' + (tab === key ? 'border-b border-primary-600 bg-[#fafaeb] font-semibold' : 'text-[#605e64]')}>
        <CategoryTabIcon tab={key} size={20} color={tab === key ? '#919526' : '#605e64'} />
        {CATEGORY_TAB_LABELS[key]}
      </button>)}
    </div>
    {tab === 'inscripciones' && <>
      <h2 className={titleClass}>Parejas inscriptas</h2>
      {division.pairs?.length ? <ol className={panel + ' divide-y divide-[#e7e7e8]'}>
        {division.pairs.map((pair, index) => <li key={pair.id} className="grid gap-3 py-4 first:pt-0 last:pb-0">
          <strong className="text-lg text-[#646707]">#{index + 1}</strong>
          <div className="flex gap-3">
            <RegistrationPlayerCell player={{ name: playerName(pair.player1), location: '' }} wrapName />
            <RegistrationPlayerCell player={{ name: playerName(pair.player2), location: '' }} wrapName />
          </div>
        </li>)}
      </ol> : <Message>Aún no hay parejas inscriptas.</Message>}
    </>}
    {tab === 'partidos' && <CategoryMatchesTab query={matches} published guest detailError={null} onRetry={() => void matches.refetch()} />}
    {tab === 'clasificatoria' && <CategoryQualifierTab query={qualifier} published guest detailError={null} onRetry={() => void qualifier.refetch()} />}
    {tab === 'cuadros' && <CategoryBracketsTab query={bracket} published guest detailError={null}
      qualifierZones={qualifier.isSuccess ? qualifier.data : undefined} onRetry={() => void bracket.refetch()} />}
  </div>
}

export function PublicTournamentPage() {
  const { eventId = '', divisionId } = useParams()
  const navigate = useNavigate()
  const { chooseContext, destination, logout, phase, user } = useAuth()
  const [enrollmentError, setEnrollmentError] = useState(false)
  const { query, missing } = usePublicTournament(eventId)
  const event = missing || query.isError ? undefined : query.data
  const division = event && event.status !== 'CANCELLED' ? event.divisions.find(item => item.id === divisionId) : undefined
  const back = () => window.history.state?.idx > 0 ? navigate(-1) : navigate(divisionId ? tournamentPath(eventId) : '/tournaments', { replace: true })

  async function requestEnrollment(enrollment: string, title: string) {
    setEnrollmentError(false)
    const player = user?.accessContexts?.find(context => context.activity === 'PLAYER' && context.playerId)
    if (destination?.kind === 'player' || (player && chooseContext('PLAYER:' + player.playerId))) {
      navigate(enrollment)
      return
    }
    if (phase === 'ready' && !await logout()) {
      setEnrollmentError(true)
      return
    }
    navigate('/login?' + new URLSearchParams({ returnUrl: enrollment, tournament: title }))
  }

  return <Screen title={event?.title ?? 'Torneo'} subtitle={division?.name} back={back}>
    {enrollmentError && <Message>No pudimos cambiar de cuenta. Volvé a intentar.</Message>}
    {missing ? <Message>Este torneo no está disponible.</Message>
      : query.isError ? <Message retry={() => void query.refetch()}>No pudimos cargar el torneo.</Message>
        : !event ? <Message>Cargando torneo…</Message>
          : event.status === 'CANCELLED' ? <Message>Este torneo fue cancelado.</Message> : divisionId ? (division && event.status !== 'PUBLISHED' ?
            <Division eventId={eventId} division={division} competition={event.status === 'IN_PROGRESS' || event.status === 'FINISHED'} /> :
            <Message>Esta categoría no está disponible.</Message>) : <>
            <EventCard detail event={tournamentCard(event, event.entryFee)} />
            {event.venues.map(venue => <p key={venue.id} className="text-sm text-[#605e64]">{venueName(venue)}</p>)}
            {event.playCalendarStatus === 'INCOMPLETE' && <Message>Horarios a confirmar</Message>}
            {event.registrationWindow && <p className="text-sm text-[#605e64]">{registrationWindowLabel(event.registrationWindow)}</p>}
            <Button variant="ghost" asChild><Link to={clubPublicPath(event.club.id)}>Ver perfil del club</Link></Button>
            <h2 className={titleClass}>Categorías</h2>
            {event.divisions.map(division => {
              const enrollment = `/app/events/${event.id}/categories/${division.id}/enroll`
              return <section key={division.id} className={panel + ' grid gap-3'}>
                {event.status === 'PUBLISHED' ? <h3 className="font-semibold">{division.name}</h3> :
                  <Link className="flex min-h-11 items-center justify-between gap-2 text-left"
                    to={tournamentPath(eventId) + '/divisions/' + encodeURIComponent(division.id)}>
                    <span className="grid gap-1"><strong>{division.name}</strong>
                      <span className="text-sm text-[#605e64]">{division.pairs?.length ?? 0} parejas inscriptas</span></span>
                    <ChevronRight aria-hidden />
                  </Link>}
                {event.registrationOpen && division.registrationOpen && event.club.status === 'ACTIVE' &&
                  <Button className="h-10 rounded-lg" disabled={phase === 'checking'} onClick={() => void requestEnrollment(enrollment, event.title)}>
                    {phase === 'ready' && destination?.kind !== 'player' && !user?.accessContexts?.some(context => context.activity === 'PLAYER')
                      ? 'Cerrar sesión e ingresar como jugador' : 'Inscribirme'}
                  </Button>}
              </section>
            })}
          </>}
  </Screen>
}
