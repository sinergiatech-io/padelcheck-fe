import { useNavigate } from 'react-router-dom'
import { RegistrationLocationFields } from '@/features/auth/RegistrationLocationFields'
import { Button } from '@/components/ui/button'
import { accessError, useEventZone } from '../api/events.api'
import { detectionMessage, useZoneDraft } from '../hooks/use-zone-draft'

function ZoneForm({ context }: { context: ReturnType<typeof useEventZone> }) {
  const navigate = useNavigate()
  const { model, state } = useZoneDraft(context.zone)
  const detecting = state.mode === 'detecting'
  const message = detectionMessage(state.problem)

  function finish(zone?: NonNullable<typeof context.zone>) {
    context.setZone(zone)
    navigate('/app/events', { replace: true })
  }

  return (
    <section className="flex flex-col gap-3">
      {context.legacy && (
        <p role="status" className="rounded-lg bg-surface p-3 text-sm">
          Ubicación anterior sin asociar: {context.legacy}. Elegí una zona del catálogo.
        </p>
      )}
      <Button variant="ghost" size="lg" className="font-semibold" onClick={() => void model.detect(true)} disabled={detecting}>
        {detecting ? 'Detectando ubicación…' : 'Detectar mi ubicación'}
      </Button>
      {message && <p role="status" className="text-sm text-dark-700">{message}</p>}
      <RegistrationLocationFields model={model} state={state} disabled={false} searchable />
      <Button type="button" size="lg" className="h-12 rounded-lg disabled:bg-[#eef0c1] disabled:opacity-100 disabled:text-[#605e64]"
        disabled={!state.selection || detecting} onClick={() => state.selection && finish(state.selection)}>
        Aplicar zona
      </Button>
      {context.profileZone && <Button variant="ghost" size="lg" className="font-semibold" onClick={() => finish()}>Usar ubicación del perfil</Button>}
    </section>
  )
}

export function EventsLocationPage() {
  const context = useEventZone()
  const permission = accessError(context.profile.error)
  return (
    <div className="mx-auto flex w-full max-w-[402px] flex-col gap-3 md:max-w-3xl">
      {permission ? <p role="alert">{permission}</p> : (
        <>
          {context.profile.isError && <div role="alert" className="rounded-2xl bg-surface p-4 text-sm">
            No pudimos cargar la ubicación del perfil.
            <Button variant="ghost" onClick={() => void context.profile.refetch()}>Reintentar</Button>
          </div>}
          {context.profile.isLoading && !context.zone
            ? <p role="status">Cargando ubicación…</p>
            : <ZoneForm context={context} />}
        </>
      )}
    </div>
  )
}
