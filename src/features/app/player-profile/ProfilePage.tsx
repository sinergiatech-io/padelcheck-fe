import { Skeleton } from '@/components/ui/skeleton'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AccountMenu } from '@/features/auth/components/AccountMenu'
import { PlayerRanking } from '@/features/ranking/PlayerRanking'
import { eventCategoryTabPath } from '@/features/app/events/category-routes'
import { ArrowBackIcon } from '@/components/icons/NavigationIcons'
import { Button } from '@/components/ui/button'
import { ArrowForwardIcon, CalendarTodayIcon, LocationOnIcon } from '@/components/icons/TournamentCardIcons'
import { EventStatusBadge } from '@/features/app/events/components/EventStatusBadge'
import { TournamentResultChip } from '@/features/app/my-tournaments/components/TournamentResultChip'
import cancelIcon from '@/assets/category-matches/cancel.svg'
import matchesPlayedIcon from '@/assets/player-profile/matches-played.svg'
import matchesWonIcon from '@/assets/player-profile/matches-won.svg'
import { ProfileAvatar } from '@/components/profile/ProfileAvatar'
import { ChevronDown, Mail, Pencil, Phone } from 'lucide-react'
import { hideProfileOn, historyResultChip, resultLabel, tournamentResultsPath, usePlayerProfile, useSportingHistory, useTournamentResults } from './profile-api'
import type { OwnProfile, Result, SportingProfile } from './profile-api'

const date = new Intl.DateTimeFormat('es-AR', { dateStyle: 'long', timeZone: 'UTC' })
const month = new Intl.DateTimeFormat('es-AR', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const utcDate = (value: string) => new Date(value + 'T00:00:00Z')

// Figma 3397:25570: «Campeón» is green; the other results stay olive (#626700 keeps AA contrast on #FAFAEB).
const resultBadge: Record<Result, string> = {
  CHAMPION: 'text-[#196e2a]',
  FINALIST: 'text-[#626700]',
  SEMIFINAL: 'text-[#626700]',
  QUARTERFINAL: 'text-[#626700]',
  UNAVAILABLE: 'text-[#626700]',
}

export function ProfileHeader({ title, back, children }: {
  title: string; back?: () => void; children?: React.ReactNode
}) {
  return <header className="sticky top-0 z-30 -mx-4 -mt-4 flex h-14 items-center gap-3 bg-dark-900 px-4 text-white">
    {back && <Button type="button" variant="ghost" size="icon" className="h-10 w-10 text-white" aria-label="Volver" onClick={back}>
      <ArrowBackIcon color="#FFFFFF" size={20} />
    </Button>}
    <h1 className="min-w-0 grow text-xl font-bold leading-7">{title}</h1>
    {children}
  </header>
}

export function ProfileError({ onRetry, children }: { onRetry: () => void; children?: string }) {
  return <div role="status" className="rounded-lg border border-[#e7e7e8] px-4 py-3 text-sm">
    <p>{children ?? 'No pudimos cargar el perfil.'}</p>
    <Button type="button" variant="link" className="mt-2" onClick={onRetry}>Reintentar</Button>
  </div>
}

export function ProfileSkeleton() {
  return <Skeleton role="status" aria-label="Cargando" className="flex flex-col gap-5 py-5">
    {[155, 40, 130].map(height => <div key={height} style={{ height }} className="rounded-2xl bg-divider" />)}
  </Skeleton>
}

function category(profile: SportingProfile) {
  if (!profile.baseCategoryName) return 'Sin categoría'
  const draw = profile.gender === 'MALE' ? 'Caballeros' : profile.gender === 'FEMALE' ? 'Damas' : ''
  return [profile.baseCategoryName, draw].filter(Boolean).join(' ')
}

export function PlayerProfilePage() {
  const { playerId } = useParams()
  const own = !playerId
  const navigate = useNavigate()
  const location = useLocation()
  const fromSearch = location.state?.fromSearch
  const profile = usePlayerProfile(playerId)
  const data = hideProfileOn(profile.error) ? undefined : profile.data
  const contact = data && 'email' in data ? data as OwnProfile : undefined
  const history = own ? '/app/my-tournaments?tab=historial' : '/app/players/' + playerId + '/history'

  return <>
    <ProfileHeader title={own ? 'Perfil' : 'Perfil de jugador'} back={own ? undefined : () => {
      if (fromSearch) navigate(-1)
      else navigate('/app/players', { replace: true })
    }}>
      {own && <AccountMenu player />}
    </ProfileHeader>
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 pt-5">
      {location.state?.saved && <p role="status" className="rounded-lg bg-[#f8f9e9] p-3 text-sm">Perfil actualizado</p>}
      {profile.isPending && <ProfileSkeleton />}
      {profile.isError && <ProfileError onRetry={() => { void profile.refetch() }} />}
      {data && <>
        <section className="relative rounded-[20px] bg-[#f8f9e9] p-4">
          <div className={'flex items-center gap-3 ' + (own ? 'pr-11' : '')}>
            <ProfileAvatar firstName={data.firstName} lastName={data.lastName} profilePhotoUrl={data.profilePhotoUrl} viewable />
            <div className="min-w-0">
              <h2 className="break-words text-2xl font-semibold leading-8">{data.firstName} {data.lastName}</h2>
              {data.city && <p className="mt-1 break-words text-[13px] text-[#605e64]">{data.city}</p>}
            </div>
          </div>
          {own && <Button asChild variant="ghost" size="icon" className="absolute right-4 top-4 h-11 w-11 text-[#605e64]">
            <Link to="/app/settings/edit" aria-label="Editar perfil"><Pencil size={18} /></Link>
          </Button>}
          <p className="mt-3 text-xs leading-4 text-[#605e64]">Categoría global</p>
          <p className="mt-1 inline-block rounded-full bg-white px-3 py-1 text-sm font-semibold">{category(data)}</p>
          {contact && <div className="mt-3 space-y-1 border-t border-[#dedfd4] pt-3 text-sm leading-5 text-[#605e64]">
            <p className="flex min-w-0 items-start gap-2"><Mail size={16} className="mt-0.5 shrink-0" /><span className="break-all">{contact.email}</span></p>
            <p className="flex items-start gap-2"><Phone size={16} className="mt-0.5 shrink-0" />{contact.phone || 'Sin teléfono'}</p>
          </div>}
        </section>
        <details className="py-2">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3">
            <h2 className="grow text-sm font-semibold">Categorías por club</h2>
            <span className="text-xs">{data.clubCategories.length} {data.clubCategories.length === 1 ? 'club' : 'clubes'}</span>
            <ChevronDown size={16} className="text-[#605e64]" />
          </summary>
          {data.clubCategories.length === 0 && <p className="text-sm text-[#605e64]">Sin categorías por club.</p>}
          {data.clubCategories.map(item => <div key={item.clubId} className="flex flex-wrap justify-between gap-2 border-b border-divider py-2 text-sm">
            <span>{item.clubName}</span><span>{item.categoryName ?? 'Sin categoría'}{own && item.observed ? ' · Observado' : ''}</span>
          </div>)}
        </details>
        <PlayerRanking key={data.playerId} playerId={data.playerId} />
        <section aria-labelledby="global-performance" className="flex flex-col gap-3 rounded-2xl bg-dark-900 p-5">
          <h2 id="global-performance" className="text-sm font-semibold leading-5 text-[#fefefe]">Rendimiento global · Histórico</h2>
          <dl className="grid grid-cols-2 gap-6">
            {[
              { label: 'Partidos jugados', count: data.stats.matchesPlayed, icon: matchesPlayedIcon },
              { label: 'Partidos ganados', count: data.stats.matchesWon, icon: matchesWonIcon },
            ].map(({ label, count, icon }) => (
              <div key={label} className="flex min-w-0 flex-col-reverse justify-end gap-1">
                <dt className="text-xs leading-4 text-[#fefefe]">{label}</dt>
                <dd className="flex items-center gap-1.5 break-all text-4xl font-semibold leading-[44px] text-primary-500">
                  <img src={icon} alt="" width={20} height={20} className="shrink-0" />
                  <span className="min-w-0">{count}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-labelledby="recent-tournaments">
          <div className="flex items-center justify-between gap-2">
            <h2 id="recent-tournaments" className="text-sm font-semibold">Últimos torneos</h2>
            <Link to={history} state={own ? undefined : { fromProfile: true, fromSearch }} className="py-3 text-sm font-medium text-[#626700]">Ver historial</Link>
          </div>
          {data.recentTournaments.length === 0 && (
            <div className="mt-2 flex flex-col items-center gap-1 rounded-2xl border border-[#dfdfdf] bg-[#fefefe] px-3 py-1">
              <img src={cancelIcon} alt="" width={24} height={24} />
              <p className="text-sm font-medium leading-5 text-[#605e64]">Sin actividad reciente</p>
              <p className="max-w-[167px] text-xs leading-4 text-[#605e64]">Los torneos finalizados van a aparecer acá.</p>
            </div>
          )}
          {data.recentTournaments.map(item => <div key={item.eventId + item.divisionId} className="flex min-h-[72px] items-center justify-between gap-3 text-sm">
            <div><p className="font-semibold">{item.tournamentName}</p><p className="text-xs text-[#605e64]">{item.categoryName} · {month.format(utcDate(item.endDate))}</p></div>
            <span className={'shrink-0 rounded-full bg-[#fafaeb] px-2.5 py-1 text-center text-xs font-medium leading-4 ' + resultBadge[item.result]}>{resultLabel[item.result]}</span>
          </div>)}
        </section>
      </>}
    </div>
  </>
}

export function PlayerHistoryPage() {
  const { playerId = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const profile = usePlayerProfile(playerId)
  const history = useSportingHistory(playerId)
  const rows = hideProfileOn(history.error) ? [] : history.data?.pages.flatMap(page => page.items) ?? []
  const name = profile.data && !hideProfileOn(profile.error) ? profile.data.firstName + ' ' + profile.data.lastName : null
  return <>
    <ProfileHeader title={name ? 'Historial de ' + name : 'Historial de torneos'} back={() => {
      if (location.state?.fromProfile) navigate(-1)
      else navigate('/app/players/' + playerId, { replace: true })
    }} />
    <div className="mx-auto flex max-w-[560px] flex-col gap-3 pt-5">
      {history.isPending && <ProfileSkeleton />}
      {history.isError && <ProfileError onRetry={() => { void history.refetch() }}>No pudimos cargar el historial.</ProfileError>}
      {history.isSuccess && rows.length === 0 && <p className="text-sm text-[#605e64]">Todavía no hay torneos finalizados.</p>}
      {rows.map(item => <Link key={item.eventId + item.divisionId} to={tournamentResultsPath(playerId, item)}
        state={{ fromHistory: true }} className="rounded-2xl border border-divider bg-surface text-sm">
        <div className="space-y-1 p-4">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-base font-semibold">{item.tournamentName}</h2>
            <span className="rounded-lg bg-primary-500 px-2 py-1 text-xs">Finalizado</span>
          </div>
          <p className="text-[#605e64]">{item.clubName}</p>
          <p className="flex items-center gap-2 text-xs text-[#605e64]"><CalendarTodayIcon color="#605E64" size={20} />{date.format(utcDate(item.endDate))}</p>
        </div>
        <dl className="space-y-1 border-t border-[#b6b5b7] px-4 py-2 text-[#605e64]">
          <div className="flex justify-between gap-2"><dt>Categoría</dt><dd className="font-semibold">{item.categoryName}</dd></div>
          <div className="flex justify-between gap-2"><dt>Instancia</dt><dd>{resultLabel[item.result]}</dd></div>
        </dl>
      </Link>)}
      {history.hasNextPage && <Button type="button" variant="secondary" loading={history.isFetchingNextPage} onClick={() => { void history.fetchNextPage() }}>Ver más</Button>}
    </div>
  </>
}

function ResultDetailRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between text-body-sm leading-8">
    <span className="font-medium text-[#605e64]">{label}</span>
    <span className="font-semibold text-[#413f46]">{value}</span>
  </div>
}

export function TournamentResultsPage() {
  const { playerId = '', eventId = '', divisionId = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const params = new URLSearchParams(location.search)
  const active = params.get('active') === '1'
  const fromMyTournaments = params.get('source') === 'my-tournaments'
  const categoryPath = eventCategoryTabPath(encodeURIComponent(eventId), encodeURIComponent(divisionId), 'cuadros')
  const query = useTournamentResults(playerId, eventId, divisionId, false, !active)
  const data = hideProfileOn(query.error) ? undefined : query.data
  const chip = data?.result && data.result in historyResultChip ? historyResultChip[data.result as keyof typeof historyResultChip] : undefined
  if (active) return <Navigate to={`/app/events/${encodeURIComponent(eventId)}/categories/${encodeURIComponent(divisionId)}`} replace />
  return <>
    <ProfileHeader title="Resultados oficiales" back={() => {
      if (location.state?.fromHistory) navigate(-1)
      else if (fromMyTournaments) navigate('/app/my-tournaments?tab=historial', { replace: true })
      else navigate('/app/players/' + playerId + '/history', { replace: true })
    }} />
    <div className="mx-auto flex w-full max-w-[402px] flex-col gap-3 pt-5 md:max-w-xl">
      {query.isPending && <ProfileSkeleton />}
      {query.isError && <ProfileError onRetry={() => { void query.refetch() }}>No pudimos cargar los resultados.</ProfileError>}
      {data && <>
        <section className="overflow-hidden rounded-2xl border border-[#e7e7e8] bg-surface">
          <div className="px-4 pt-2">
            <div className="flex items-center justify-between py-2">
              <h2 className="min-w-0 truncate text-base font-bold leading-8 text-dark-900">{data.tournament}</h2>
              {data.status && <EventStatusBadge status={data.status} className="ml-2 shrink-0 rounded-lg px-2 py-1" />}
            </div>
            <div className="pb-2">
              {data.club && <p className="text-body-sm font-medium leading-8 text-[#605e64]">{data.club}</p>}
              {data.locationName && <div className="flex items-center gap-2">
                <LocationOnIcon size={24} color="#605E64" />
                <span className="text-caption font-medium leading-8 text-[#605e64]">{data.locationName}</span>
              </div>}
              {data.date && <div className="flex h-6 items-center gap-2">
                <CalendarTodayIcon size={24} color="#605E64" />
                <span className="text-caption font-medium leading-6 text-[#605e64]">{date.format(utcDate(data.date))}</span>
              </div>}
            </div>
          </div>
          <div className="border-t border-[#b6b5b7] px-4 py-2">
            <ResultDetailRow label="Categoría" value={data.category} />
            {data.partnerName && <ResultDetailRow label="Compañero" value={data.partnerName} />}
            {chip ? <div className="flex items-center justify-between">
              <span className="text-body-sm font-medium leading-8 text-[#605e64]">Resultado</span>
              <TournamentResultChip result={chip} />
            </div> : data.result === 'UNAVAILABLE' || !data.matches.length
              ? <ResultDetailRow label="Resultado" value="Resultado no disponible" /> : null}
          </div>
          <Link to={categoryPath} className="flex items-center justify-between px-4 py-1">
            <span className="text-body-sm font-semibold leading-8 text-primary-600">Ver cuadro de la categoría</span>
            <ArrowForwardIcon size={24} color="#B7BC33" />
          </Link>
        </section>
        {!data.matches.length && <p className="text-sm">Resultado no disponible</p>}
        {data.matches.map(match => <article key={match.id} className="space-y-1 rounded-2xl border border-[#e7e7e8] bg-surface p-4 text-sm">
          {match.stage && <p className="text-[11px] font-semibold uppercase tracking-wide text-[#929195]">{match.stage}</p>}
          <h3 className="font-semibold">{match.home} vs. {match.away}</h3>
          <p>{match.walkover ? 'Walkover' : match.sets.length ? match.sets.map(set => set.home + '–' + set.away).join(' · ') : 'Marcador no disponible'}</p>
          <p className="text-[#605e64]">Ganadores: {match.winner}</p>
        </article>)}
      </>}
    </div>
  </>
}
