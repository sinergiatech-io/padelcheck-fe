import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, useBlocker, useLocation, useNavigate } from 'react-router-dom'
import backIcon from '@/assets/direct-club-player/back.svg'
import searchIcon from '@/assets/direct-club-player/search.svg'
import searchNotice from '@/assets/direct-club-player/search-notice.svg'
import draftNotice from '@/assets/direct-club-player/draft-notice.svg'
import linkNotice from '@/assets/direct-club-player/link-notice.svg'
import personIcon from '@/assets/direct-club-player/person.svg'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { ClubBottomNav } from '../category-policy/ClubBottomNav'
import { useCatalog } from '../events/use-divisions'
import { PlayerPrivacyFields } from '@/features/auth/components/PrivacyFields'
import { candidateCategory, fullName, useDirectClubPlayer } from './use-direct-club-player'

const field = 'h-14 w-full rounded-[8px] border border-[#929195] bg-[#fefefe] px-4 text-sm placeholder:text-[#605e64] focus-visible:outline-primary-500'

export function DirectClubPlayerPage() {
  const { destination, user } = useAuth()
  const { state } = useLocation()
  if (destination?.kind !== 'club' || !user) return <Navigate to="/app" replace />
  const clubId = destination.clubId
  const membership = user.accessContexts?.find(item => item.activity === 'CLUB' && item.clubId === clubId)
  const origin = typeof state?.fromClubPlayers === 'string' ? state.fromClubPlayers : undefined
  if (!origin) return <Navigate to="/club/players" replace />
  if (membership?.role !== 'CLUB_ADMIN') return <p role="alert">No tenés permiso para agregar jugadores a este club.</p>
  return <DirectPlayer key={`${user.userId}:${clubId}`} clubId={clubId} accountId={user.userId} origin={origin} />
}

function DirectPlayer({ clubId, accountId, origin }: { clubId: string; accountId: string; origin: string }) {
  const navigate = useNavigate()
  const [returning, setReturning] = useState(false)
  const flow = useDirectClubPlayer(accountId, clubId, origin, () => setReturning(true))
  const catalog = useCatalog()
  const blocker = useBlocker(flow.saving)
  useEffect(() => {
    if (blocker.state === 'blocked') blocker.reset()
  }, [blocker])
  useEffect(() => {
    if (returning && !flow.saving) navigate(-1)
  }, [returning, flow.saving, navigate])

  const title = { search: 'Agregar jugador', create: 'Crear jugador', link: 'Vincular jugador' }[flow.view]
  const submitLabel = flow.view === 'create' ? 'Crear jugador' : 'Vincular al club'

  return <div className="flex h-dvh flex-col bg-[#fefefe] text-dark-900">
    <header className="flex h-14 shrink-0 items-center gap-2 bg-dark-900 px-4 text-white">
      <button type="button" className="grid size-8 place-items-center" aria-label="Volver" onClick={flow.back} disabled={flow.saving}>
        <img src={backIcon} alt="" width={24} height={24} />
      </button>
      <h1 className="text-xl font-bold">{title}</h1>
    </header>
    <form className="flex min-h-0 flex-1 flex-col" noValidate onSubmit={e => { e.preventDefault(); void flow.save() }}>
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-xl flex-col gap-4 p-4">
          {flow.denied ? <p role="alert">No tenés permiso para agregar jugadores a este club.</p> : <>
            {flow.view === 'search' && <>
              <p className="text-xs text-[#605e64]">Buscá un perfil global por nombre o email.</p>
              <div className="flex h-14 items-center gap-2.5 rounded-[8px] border border-[#929195] px-4 focus-within:ring-2 focus-within:ring-primary-500">
                <img src={searchIcon} alt="" width={24} height={24} />
                <input className="min-w-0 flex-1 text-sm outline-none" maxLength={254}
                  aria-label="Buscar por nombre o email" placeholder="Buscar por nombre o email" value={flow.query}
                  onChange={e => flow.setQuery(e.target.value)} />
              </div>
              {flow.query.trim().length < 2 && <Notice icon={searchNotice} title="Buscá antes de crear">Encontrá un perfil existente para vincularlo. También podés crear uno nuevo.</Notice>}
              {flow.pending && <p role="status">Buscando jugadores…</p>}
              {flow.showSearch && flow.search.isError && <div role="alert" className="text-sm">
                <p>No pudimos cargar jugadores.</p><Button type="button" variant="secondary" onClick={() => {
                  if (flow.search.isFetchNextPageError) void flow.search.fetchNextPage({ cancelRefetch: false })
                  else void flow.search.refetch({ cancelRefetch: false })
                }}>Reintentar</Button>
              </div>}
              {flow.showSearch && flow.search.isSuccess && !flow.candidates.length && <Notice title="Sin resultados">Probá con otro nombre o email, o creá un jugador nuevo.</Notice>}
              {flow.candidates.length > 0 && <ul className="grid gap-2">
                {flow.candidates.map(player => <li key={player.playerId}>
                  <button type="button" className="w-full rounded-lg border border-divider p-3 text-left"
                    onClick={() => flow.select(player)}>
                    <span className="block text-sm font-semibold">{fullName(player)}</span>
                    <span className="break-all text-xs text-[#605e64]">{[player.email, candidateCategory(player)].filter(Boolean).join(' · ')}</span>
                  </button>
                </li>)}
              </ul>}
              {flow.showSearch && flow.search.hasNextPage && !flow.search.isError && <Button type="button" variant="secondary"
                loading={flow.search.isFetchingNextPage} onClick={() => void flow.search.fetchNextPage({ cancelRefetch: false })}>Ver más jugadores</Button>}
            </>}
            {flow.view === 'create' && <>
              <p className="text-xs text-[#605e64]">Nuevo jugador para tu club</p>
              {([
                ['firstName', 'Nombre', 'Ingresá su nombre'],
                ['lastName', 'Apellido', 'Ingresá su apellido'],
                ['email', 'Email', 'nombre@ejemplo.com'],
              ] as const).map(([key, label, placeholder]) =>
                <Field key={key} id={key} label={label} error={flow.errors[key]}>
                  <input id={key} required type={key === 'email' ? 'email' : 'text'} className={field} maxLength={key === 'email' ? 254 : 100}
                    aria-invalid={Boolean(flow.errors[key])} aria-describedby={flow.errors[key] ? `${key}-error` : undefined}
                    disabled={flow.saving} value={flow.draft[key]} placeholder={placeholder} onChange={e => flow.update(key, e.target.value)} />
                </Field>)}
              <Field id="gender" label="Sexo / rama" error={flow.errors.gender}>
                <select id="gender" required className={field} value={flow.draft.gender} disabled={flow.saving}
                  aria-invalid={Boolean(flow.errors.gender)} aria-describedby={flow.errors.gender ? 'gender-error' : undefined}
                  onChange={e => flow.update('gender', e.target.value === 'MALE' ? 'MALE' : e.target.value === 'FEMALE' ? 'FEMALE' : '')}>
                  <option value="">Seleccionar</option><option value="MALE">Caballeros</option><option value="FEMALE">Damas</option>
                </select>
              </Field>
              <Field id="categoryId" label="Categoría base inicial" error={flow.errors.categoryId}>
                <select id="categoryId" required className={field} value={flow.draft.categoryId} disabled={flow.saving || !catalog.data}
                  aria-invalid={Boolean(flow.errors.categoryId)} aria-describedby={flow.errors.categoryId ? 'categoryId-error' : undefined}
                  onChange={e => flow.update('categoryId', e.target.value)}>
                  <option value="">{catalog.isPending ? 'Cargando categorías…' : 'Seleccionar'}</option>
                  {catalog.data?.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </Field>
              <PlayerPrivacyFields age={flow.draft.ageDeclaration} setAge={value => flow.update('ageDeclaration', value)}
                requested={flow.draft.publicationRequested} setRequested={value => flow.update('publicationRequested', value)}
                disabled={flow.saving} error={flow.errors.ageDeclaration} />
              {catalog.isError && <Button type="button" variant="secondary" onClick={() => void catalog.refetch()}>Reintentar carga de categorías</Button>}
              <Notice icon={draftNotice} title="Acceso pendiente de activación">El jugador quedará disponible para el club. Recibirá una invitación para activar su acceso.</Notice>
            </>}
            {flow.view === 'link' && flow.candidate && <>
              <p className="text-xs text-[#605e64]">Agregar a tu club · Perfil global</p>
              <Notice icon={linkNotice} title={flow.alreadyLinked ? 'Este jugador ya está vinculado a tu club.' : 'Vincular este jugador al club'}>
                {flow.alreadyLinked ? 'Podés encontrarlo en el listado de jugadores.' : 'Solo agregaremos el vínculo a tu club. Su identidad, categoría global y acceso se conservan.'}
              </Notice>
              <div className="flex min-h-14 items-center gap-2 rounded-lg border border-primary-500 bg-[#f8f8e9] p-2 text-sm font-semibold">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#eef0c1]"><img src={personIcon} alt="" /></span>
                <span>{fullName(flow.candidate)}</span>
              </div>
              <div className="break-all text-xs"><p>{flow.candidate.email}</p><p>{candidateCategory(flow.candidate)}</p></div>
            </>}
            {flow.error && <p role="alert" className="rounded-lg bg-[#fdecec] p-3 text-sm">{flow.error}</p>}
          </>}
        </div>
      </main>
      <footer className="mx-auto grid w-full max-w-xl gap-2 p-4 pb-6">
        {!flow.denied && (flow.view === 'search'
          ? <Button key="open-create" type="button" className="h-12 rounded-[8px]" onClick={flow.startCreate}>Crear nuevo jugador</Button>
          : flow.alreadyLinked ? <Button key="locate" type="button" className="h-12 rounded-[8px]" onClick={flow.locate}>Ver en el listado</Button>
            : <Button key="submit" type="submit" className="h-12 rounded-[8px]" loading={flow.saving}>{flow.error ? 'Reintentar' : submitLabel}</Button>)}
        <Button type="button" variant="ghost" className="h-12 rounded-[8px] bg-[#e7e7e8]" disabled={flow.saving} onClick={flow.cancel}>Cancelar</Button>
      </footer>
    </form>
    <ClubBottomNav selectedLabel="Jugadores" busy={flow.saving} onPlayers={flow.cancel}
      onDashboard={() => navigate('/app')} onClub={() => navigate('/club/settings')} />
  </div>
}

function Notice({ title, children, icon }: { title: string; children: ReactNode; icon?: string }) {
  return <div className="flex items-center gap-4 rounded-lg border border-[#bbd2ff] bg-[#eaf2fd] p-3 text-sm">
    {icon && <img className="ml-0.5 shrink-0" src={icon} alt="" width={20} height={20} />}
    <div><p className="font-semibold">{title}</p>
      <p className="mt-0.5 text-xs text-[#605e64]">{children}</p></div>
  </div>
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return <div className="flex flex-col gap-2">
    <label htmlFor={id} className="text-sm font-medium">{label} <span aria-hidden className="text-error">*</span></label>
    {children}
    {error && <p id={`${id}-error`} role="alert" className="text-xs text-error">{error}</p>}
  </div>
}
