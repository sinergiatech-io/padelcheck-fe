import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/context/AuthContext'
import { AppBottomNav } from '@/features/app/layout/components/AppBottomNav'
import { Banner } from '@/features/club/events/division-ui'
import { ClubBottomNav } from '@/features/club/category-policy/ClubBottomNav'
import { absoluteMedia, framedMediaStyle } from '@/features/club/profile/club-profile-model'
import { API_BASE } from '@/lib/constants'
import { RankingEmpty, RankingHeader, RankingLoading } from './ranking-ui'
import { OPEN, genders, rankingYears, useLeaderboard, useRankingCategories, useRankingClub, type RankingGender } from './ranking-api'

function Filter({ label, value, options, onChange }: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return <div className="min-w-0 space-y-2">
    <p className="text-sm font-medium">{label}</p>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-14 rounded-[8px] border-[#929195] px-2 font-medium shadow-none min-[380px]:px-4">
        <SelectValue placeholder="…" />
      </SelectTrigger>
      <SelectContent>
        {options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  </div>
}

export function RankingPage() {
  const { clubId = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, destination } = useAuth()
  const playerNav = Boolean(user && destination?.kind === 'player')
  // Shared route: only the club admin (e.g. coming from «Mi Club» → «Ver ranking del club») gets the club bottom nav.
  const clubNav = destination?.kind === 'club'
  const years = rankingYears()
  const [year, setYear] = useState(years[0])
  const [gender, setGender] = useState<RankingGender>('MALE')
  const [selected, setSelected] = useState<string>()
  const club = useRankingClub(clubId)
  const categories = useRankingCategories()
  const category = selected ?? categories.data?.[0]?.id ?? (categories.isSuccess ? OPEN : '')
  const ranking = useLeaderboard(clubId, year, gender, category)
  const rows = ranking.data?.pages.flat().filter(row => row.points > 0) ?? []
  const failed = club.isError || categories.isError || (ranking.isError && !ranking.isFetchNextPageError)
  const loading = club.isPending || categories.isPending || ranking.isPending
  const logo = absoluteMedia(club.data?.logoUrl, API_BASE)

  function retry() {
    if (club.isError) void club.refetch()
    if (categories.isError) void categories.refetch()
    if (ranking.isError) void ranking.refetch()
  }

  return <div className="flex h-dvh flex-col bg-[#fefefe] text-dark-900">
    <RankingHeader title="Ranking del club" onBack={() => {
      const profilePath = '/clubs/' + encodeURIComponent(clubId) + '/public'
      if (location.state?.fromClub) navigate(-1)
      else navigate(profilePath, { replace: true })
    }} />
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-xl flex-col gap-4 p-4">
        {club.data && <div className="flex min-h-16 items-center gap-4">
          {logo && <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-dark-900">
            <img src={logo} alt="" style={framedMediaStyle(club.data.logoFraming, 'contain')} />
          </div>}
          <h2 className="break-words text-lg font-semibold">{club.data.name}</h2>
        </div>}
        <div className="grid grid-cols-[94fr_156fr_104fr] gap-2">
          <Filter label="Año" value={String(year)} onChange={value => setYear(Number(value))}
            options={years.map(value => ({ value: String(value), label: String(value) }))} />
          <Filter label="Sexo" value={gender} onChange={value => setGender(value as RankingGender)}
            options={Object.entries(genders).map(([value, label]) => ({ value, label }))} />
          <Filter label="Categoría" value={category} onChange={setSelected}
            options={[...(categories.data ?? []).map(item => ({ value: item.id, label: item.name })), { value: OPEN, label: 'OPEN' }]} />
        </div>
        {failed ? <div className="mt-6 grid gap-4">
          <Banner tone="error" title="No pudimos cargar el ranking" />
          <Button type="button" className="h-11 rounded-[8px]" onClick={retry}>Reintentar</Button>
        </div>
          : loading ? <div className="mt-6"><RankingLoading>Cargando ranking...</RankingLoading></div>
            : !rows.length ? <div className="mt-6"><RankingEmpty>Todavía no hay jugadores con puntos en este ranking</RankingEmpty></div>
              : <section aria-labelledby="ranking-standings" className="rounded-[8px] bg-[#fbf3e5] px-3 pb-1 pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <h2 id="ranking-standings" className="text-lg font-semibold">Clasificación</h2>
                  <span className="text-xs text-[#605e64]">Puntos</span>
                </div>
                <ol className="divide-y divide-[#e7e7e8]">
                  {rows.map(row => <li key={row.playerId} className="grid min-h-10 grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 py-1 text-sm leading-5">
                    <span className={'rounded py-0.5 text-center text-[#605e64] ' + (row.position === 1 ? 'bg-[#eef0c1]' : '')}>{row.position}</span>
                    <span className="break-words font-semibold">{row.firstName} {row.lastName}</span>
                    <span className="font-semibold tabular-nums">{row.points}</span>
                  </li>)}
                </ol>
                {ranking.isFetchNextPageError && <Banner tone="error" title="No pudimos cargar más posiciones" />}
                {ranking.hasNextPage && <Button type="button" variant="ghost" className="h-11 w-full"
                  loading={ranking.isFetchingNextPage} loadingLabel="Cargando…" onClick={() => void ranking.fetchNextPage()}>
                  {ranking.isFetchNextPageError ? 'Reintentar' : 'Ver más posiciones'}
                </Button>}
              </section>}
      </div>
    </main>
    {playerNav && <AppBottomNav eventsActive inline />}
    {clubNav && <ClubBottomNav onDashboard={() => navigate('/app')} onClub={() => navigate('/club/settings')} />}
  </div>
}
