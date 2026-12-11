import { Skeleton } from '@/components/ui/skeleton'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import addIcon from '@/assets/club-linked-players/add.svg'
import arrowIcon from '@/assets/club-linked-players/arrow.svg'
import searchIcon from '@/assets/club-linked-players/search.svg'
import trophyIcon from '@/assets/club-linked-players/trophy.svg'
import loadingIcon from '@/assets/club-linked-players/loading.svg'
import errorIcon from '@/assets/club-linked-players/error.svg'
import clearIcon from '@/assets/club-linked-players/clear.svg'
import emptyIcon from '@/assets/club-linked-players/empty.svg'
import { useAuth } from '@/context/AuthContext'
import { AppTopbar } from '@/features/app/layout/components/AppTopbar'
import { ClubBottomNav } from '../category-policy/ClubBottomNav'
import { playerCategory, useLinkedPlayers } from './use-linked-players'

export function ClubPlayersPage() {
  const { destination, user } = useAuth()
  if (destination?.kind !== 'club' || !user) return <p role="alert">No tenés permiso para consultar los jugadores de este club.</p>
  const clubId = destination.clubId
  const membership = user.accessContexts?.find(item => item.activity === 'CLUB' && item.clubId === clubId)
  const canRead = membership?.permissions?.includes('MANAGE_PLAYERS') ?? true
  const canAdd = canRead && membership?.role === 'CLUB_ADMIN'
  return <ClubPlayers key={`${user.userId}:${clubId}`} accountId={user.userId} clubId={clubId} canRead={canRead} canAdd={canAdd} />
}

function ClubPlayers({ accountId, clubId, canRead, canAdd }: {
  accountId: string
  clubId: string
  canRead: boolean
  canAdd: boolean
}) {
  const { key } = useLocation()
  const navigate = useNavigate()
  const flow = useLinkedPlayers(accountId, clubId, key, canRead)
  const scroller = useRef<HTMLElement>(null)
  const sentinel = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const { addition, applyAddition, loadMore } = flow

  useEffect(() => {
    if (addition) applyAddition(addition)
  }, [addition, applyAddition])
  useLayoutEffect(() => {
    if (flow.loaded || flow.position.offset === 0) scroller.current?.scrollTo(0, flow.position.offset)
  }, [flow.loaded, flow.position])

  useEffect(() => {
    const target = sentinel.current
    if (!target || !scroller.current || !flow.hasMore || flow.loadingMore || flow.incrementalError) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) loadMore()
    }, { root: scroller.current, rootMargin: '160px' })
    observer.observe(target)
    return () => observer.disconnect()
  }, [flow.hasMore, flow.loadingMore, flow.incrementalError, loadMore])

  const add = () => {
    flow.remember()
    navigate('/club/players/add', { state: { fromClubPlayers: key } })
  }
  const button = <Button className="h-12 w-full gap-2 rounded-[8px] text-dark-900" onClick={add}>
    <img src={addIcon} alt="" width={24} height={24} />Agregar jugador
  </Button>
  const emptyClub = flow.loaded && !flow.name && !flow.rows.length
  const showFooter = canAdd && !flow.denied && (flow.rows.length > 0 || flow.pending || (flow.initialError && !!flow.name))

  return <div className="flex h-dvh flex-col bg-[#f4f4f4] text-dark-900">
    <AppTopbar onOpenSidebar={() => undefined} />
    <main ref={scroller} className="min-h-0 flex-1 overflow-y-auto"
      onScroll={event => { flow.offset.current = event.currentTarget.scrollTop }}>
      <div className={`mx-auto flex min-h-full max-w-xl flex-col gap-4 p-4 ${emptyClub ? 'justify-center' : ''}`}>
        {flow.denied ? <Notice title="Acceso restringido" details="No tenés permiso para consultar los jugadores de este club."
          icon={errorIcon} style="restricted" /> : <>
          {!emptyClub && <div className="flex h-14 items-center gap-2.5 rounded-[8px] border border-[#929195] bg-[#fefefe] pl-4 pr-1 focus-within:ring-2 focus-within:ring-primary-500">
            <img src={searchIcon} alt="" width={24} height={24} />
            <input ref={input} className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:text-[#605e64]"
              value={flow.query} onChange={e => flow.edit(e.target.value)} maxLength={201}
              aria-label="Buscar por nombre" placeholder="Buscar por nombre" />
            {flow.query && <button type="button" className="grid size-11 place-items-center rounded-lg text-[#605e64]"
              aria-label="Limpiar búsqueda" onClick={() => { flow.edit(''); input.current?.focus() }}><img src={clearIcon} alt="" /></button>}
          </div>}
          {flow.notice && <div role="status" className="rounded-lg bg-[#f8f8e9] p-3 text-sm">
            <p>{flow.notice.message}</p>
            {flow.previous && <button type="button" className="mt-2 font-semibold underline" onClick={flow.restorePrevious}>Volver a mi consulta anterior</button>}
          </div>}
          {flow.pending && <>
            <Notice title={flow.name ? `Buscando «${flow.name}»` : 'Cargando jugadores'} icon={loadingIcon}
              details={flow.name ? 'Consultamos todos los jugadores vinculados al club.' : 'Estamos preparando el listado de tu club.'} style="loading" />
            <Skeleton aria-hidden className="grid gap-3">
              {[1, 2, 3].map(n => <div key={n} className="h-[120px] rounded-xl bg-[#e7e7e8]" />)}
            </Skeleton>
          </>}
          {flow.initialError && <>
            <p className="mb-6 text-sm font-semibold">{flow.name ? 'Búsqueda sin completar' : 'Jugadores del club'}</p>
            <Notice title={flow.name ? 'No pudimos completar la búsqueda' : 'No pudimos cargar los jugadores'}
              details={flow.name ? `Conservamos «${flow.name}». Reintentá o tocá la X para limpiar.` : 'Intentá nuevamente para consultar el listado.'}
              icon={errorIcon} style="error" />
            <Button className="h-12 rounded-[8px]" onClick={flow.retry}>Reintentar</Button>
          </>}
          {emptyClub && <>
            <Empty title="Todavía no hay jugadores vinculados a tu club" icon={emptyIcon}
              details={canAdd ? 'Agregá un jugador para tenerlo disponible en futuras inscripciones.' : undefined} />
            {canAdd && <div className="mt-2">{button}</div>}
          </>}
          {flow.loaded && flow.name && !flow.rows.length && <>
            <p className="mb-6 text-sm font-semibold">0 coincidencias</p>
            <Empty title="No encontramos jugadores con ese nombre" icon={searchIcon} details="Probá con otro nombre o tocá la X para limpiar la búsqueda." />
          </>}
          {flow.rows.length > 0 && <>
            <div>
              <p className="text-sm font-semibold">{flow.count} {flow.name
                ? flow.count === 1 ? 'coincidencia' : 'coincidencias'
                : flow.count === 1 ? 'jugador vinculado' : 'jugadores vinculados'}</p>
              <p className="mt-1 text-xs text-[#605e64]">Ordenados por nombre · A–Z</p>
            </div>
            <ul className="mt-1 space-y-3">
              {flow.rows.map(player => <li key={player.playerId}>
                <Link to={`/club/players/${encodeURIComponent(player.playerId)}`} state={{ fromClubPlayers: true }}
                  onClick={flow.remember} className="flex items-center gap-3 rounded-2xl border border-divider bg-[#fefefe] p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-3">
                      <span aria-hidden className="grid size-12 shrink-0 place-content-center rounded-full bg-[#edefbd] text-sm font-semibold">
                        {player.firstName.charAt(0)}{player.lastName.charAt(0)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="min-w-0 flex-1 break-words text-lg font-semibold leading-6">{player.firstName} {player.lastName}</p>
                          {player.observed && <span className="rounded-full bg-[#fbf2e3] px-2 py-1 text-xs font-medium text-[#624000]">Observado</span>}
                        </div>
                        <span className="mt-2 inline-block rounded-full bg-[#f8f8e9] px-2 py-1 text-xs font-medium">{playerCategory(player)}</span>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2 text-sm font-medium text-[#605e64]">
                      <img src={trophyIcon} alt="" width={24} height={24} />
                      <span>{player.tournamentsPlayed} {player.tournamentsPlayed === 1 ? 'torneo' : 'torneos'} en este club</span>
                    </div>
                    {player.tournamentsPlayed === 0 && <p className="mt-1 pl-8 text-xs text-[#605e64]">Sin participaciones en este club.</p>}
                  </div>
                  <img src={arrowIcon} alt="" width={20} height={20} className="shrink-0" />
                </Link>
              </li>)}
            </ul>
            {flow.loadingMore && <p role="status" className="text-center text-sm">Cargando más jugadores…</p>}
            {flow.incrementalError && <Retry text="No pudimos cargar más jugadores." onRetry={() => loadMore(true)} />}
            {!flow.hasMore && <p className="text-center text-xs text-[#605e64]">No hay más resultados.</p>}
            <div ref={sentinel} aria-hidden />
          </>}
        </>}
      </div>
    </main>
    {showFooter && <div className="shrink-0 border-t border-divider bg-[#fefefe] p-4 pb-[23px]">
      <div className="mx-auto max-w-xl">{button}</div>
    </div>}
    <ClubBottomNav selectedLabel="Jugadores" onPlayers={() => undefined}
      onDashboard={() => navigate('/app')} onClub={() => navigate('/club/settings')} />
  </div>
}

function Notice({ title, details, icon, style }: {
  title: string; details: string; icon: string; style: 'loading' | 'error' | 'restricted'
}) {
  const colors = { loading: 'border-[#bbd2ff] bg-[#eaf2fd]', error: 'border-[#ffbebe] bg-[#fdecec]', restricted: 'border-divider bg-[#f6f6f6]' }
  return <div role={style === 'loading' ? 'status' : 'alert'} className={`flex min-h-[62px] items-center gap-3 rounded-lg border px-3 py-1 ${colors[style]}`}>
    <img src={icon} alt="" className="shrink-0" />
    <div><p className="break-words text-sm font-semibold">{title}</p><p className="break-words text-xs text-[#605e64]">{details}</p></div>
  </div>
}

function Empty({ title, details, icon }: { title: string; details?: string; icon: string }) {
  return <div role="status" className="flex min-h-[90px] flex-col items-center justify-center gap-1 rounded-2xl border border-divider bg-[#fefefe] px-4 py-1 text-center">
    <img src={icon} alt="" />
    <p className="text-sm font-medium text-[#605e64]">{title}</p>
    {details && <p className="text-xs text-[#77767a]">{details}</p>}
  </div>
}

function Retry({ text, onRetry }: { text: string; onRetry: () => void }) {
  return <div role="alert" className="rounded-lg border border-divider bg-white p-3 text-sm">
    <p>{text} Intentá nuevamente.</p>
    <Button variant="secondary" className="mt-2" onClick={onRetry}>Reintentar</Button>
  </div>
}
