import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/context/AuthContext'
import { ClubBottomNav } from '@/features/club/category-policy/ClubBottomNav'
import { Banner } from '@/features/club/events/division-ui'
import { masterModes, pointFields, useRankingSettings } from './ranking-api'
import { RankingHeader, RankingLoading } from './ranking-ui'

const home = '/club/settings'

function Editor({ clubId, userId }: { clubId: string; userId: string }) {
  const navigate = useNavigate()
  const { query, values, mode, invalid, mutation, canSave, setPoint, setMode, save } = useRankingSettings(clubId, userId)
  const busy = mutation.isPending
  const scroll = useRef<HTMLElement>(null)
  useEffect(() => {
    if (mutation.isError || mutation.isSuccess) scroll.current?.scrollTo({ top: 0 })
  }, [mutation.isError, mutation.isSuccess])
  return <form className="flex min-h-0 flex-1 flex-col" onSubmit={event => { event.preventDefault(); save() }}>
    <RankingHeader title="Ranking y puntuación" disabled={busy} onBack={() => navigate(home)} />
    <main ref={scroll} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
      <div className="mx-auto flex max-w-xl flex-col gap-6">
        {query.isError ? <div className="grid gap-4">
          <Banner tone="error" title="No pudimos cargar la configuración" />
          <Button type="button" className="h-11 rounded-[8px]" onClick={() => void query.refetch()}>Reintentar</Button>
        </div> : !values ? <div className="mt-6"><RankingLoading>Cargando configuración...</RankingLoading></div> : <>
          {mutation.isError && <Banner tone="error" title="No pudimos guardar los cambios">Tus cambios siguen en el formulario.</Banner>}
          {mutation.isSuccess && <Banner tone="success" title="Cambios guardados" />}
          <section aria-labelledby="points-title">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h2 id="points-title" className="text-lg font-semibold leading-6">Tabla de puntos</h2>
              <span className="text-sm font-medium text-[#605e64] min-[380px]:min-w-[130px]">{query.data?.pointsTableSource === 'CLUB_OVERRIDE' ? 'Personalizada' : 'Predeterminada'}</span>
            </div>
            <p className="mt-2 text-sm font-medium leading-5">Los cambios se aplican a las divisiones que finalicen después de guardar.</p>
            <div className="mt-6 space-y-2">
              {pointFields.map(([field, label]) => <label key={field} className="flex min-h-14 items-center justify-between gap-4 text-sm font-medium">
                <span>{label}</span>
                <Input inputMode="numeric" value={values[field]} disabled={busy} aria-invalid={invalid.includes(field)}
                  className="h-14 w-[88px] shrink-0 rounded-[8px] border-[#929195] px-4 shadow-none aria-[invalid=true]:border-[#aa3030]"
                  onChange={event => setPoint(field, event.target.value)} />
              </label>)}
            </div>
            {invalid.length > 0 && <p role="alert" className="mt-2 text-sm text-[#aa3030]">Ingresá números enteros entre 0 y 2147483647.</p>}
          </section>
          <fieldset className="space-y-3" disabled={busy}>
            <legend className="mb-2 text-lg font-semibold">Selección del Master</legend>
            {masterModes.map(([value, label, detail]) => <label key={value} className="flex items-start gap-2">
              <input type="radio" name="master-mode" checked={mode === value} onChange={() => setMode(value)} className="mt-1 size-5 shrink-0 accent-[#777d00]" />
              <span><span className="block text-sm font-semibold">{label}</span>
                <span className="block text-xs leading-4 text-[#605e64]">{detail}</span></span>
            </label>)}
          </fieldset>
        </>}
      </div>
    </main>
    {!!values && !query.isError && <footer className="px-4 pb-6 pt-4">
      <Button type="submit" className={`mx-auto flex h-12 w-full max-w-xl rounded-[8px] ${busy ? '' : 'disabled:bg-[#eef0c1] disabled:text-[#605e64] disabled:opacity-100'}`}
        disabled={!canSave} loading={busy} loadingLabel="Guardando…" loadingMobileOnly={false}>
        {busy ? 'Guardando…' : mutation.isError ? 'Reintentar' : 'Guardar cambios'}
      </Button>
    </footer>}
    <ClubBottomNav onDashboard={() => navigate('/app')} onClub={() => navigate(home)} busy={busy} />
  </form>
}

export function RankingSettingsPage() {
  const { user, destination, phase } = useAuth()
  const navigate = useNavigate()
  const context = destination?.kind === 'club'
    ? user?.accessContexts?.find(item => item.activity === 'CLUB' && item.clubId === destination.clubId) : undefined
  const clubId = context?.clubId

  return <div className="flex h-dvh flex-col bg-[#fefefe] text-dark-900">
    {phase === 'ready' && user && clubId && context.permissions?.includes('MANAGE_CLUB_SETTINGS')
      ? <Editor key={user.userId + ':' + clubId} clubId={clubId} userId={user.userId} />
      : <>
        <RankingHeader title="Ranking y puntuación" onBack={() => navigate(home)} />
        <p role="alert" className="p-4 text-sm">No tenés permiso para gestionar la configuración de este club.</p>
      </>}
  </div>
}
