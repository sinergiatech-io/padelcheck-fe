import { useEffect, useState } from 'react'
import { API_BASE } from '@/lib/constants'
import { createApiClient } from '@/lib/http-client'
import { parseResume, type ResumeSnapshot } from '@/features/club-onboarding/model'
import { Button } from '@/components/ui/button'
import { AuthScreen } from './AuthScreen'
import { RegistrationBanner } from './RegistrationShell'
import check from '@/assets/club-events/banner-check.svg?url'

const client = createApiClient({ baseUrl: API_BASE, getToken: () => null })
export function ClubContinuation({ sessionId, token, onContinue, onClose, error }: { sessionId: string; token: string; onContinue: () => void; onClose: () => void; error?: string }) {
  const [snapshot, setSnapshot] = useState<ResumeSnapshot>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setFailed(false)
    void client.get<unknown>(`/onboarding/clubs/resume?sessionId=${encodeURIComponent(sessionId)}`, { signal: controller.signal, headers: { 'X-Onboarding-Continuation': token } }).then(value => {
      const parsed = parseResume(value)
      if (!parsed) throw new Error('Invalid onboarding progress')
      if (!controller.signal.aborted) setSnapshot(parsed)
    }).catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [sessionId, token, attempt])
  const initial = snapshot?.step === 'CLUB'
  const label = snapshot?.step === 'PLAN' ? 'Continuar con el plan' : snapshot?.step === 'VENUE' ? 'Continuar con la sede' : snapshot?.step === 'DONE' ? 'Continuar' : 'Completar datos del club'
  return <AuthScreen identity>
    <h1 className="text-2xl font-semibold leading-8">{snapshot && !initial ? 'Retomá donde quedaste' : 'Sigamos con tu club'}</h1>
    {snapshot ? <>
      <p className="mt-5 text-base leading-6 text-[#605E64]">{initial ? 'El siguiente paso es completar los datos del club.' : 'Conservamos los datos que ya guardaste. Los campos sin guardar pueden requerir que los completes de nuevo.'}</p>
      <div className="mt-5"><RegistrationBanner tone={initial ? 'success' : 'info'} icon={initial ? undefined : check} title={initial ? 'Identidad y email confirmados' : snapshot.step === 'PLAN' ? 'Club guardado · Falta elegir plan' : snapshot.step === 'VENUE' ? 'Club y plan guardados · Falta configurar la sede' : 'Registro guardado'} detail={initial ? 'Tu cuenta y email están confirmados.' : snapshot.step === 'PLAN' ? 'Después vas a configurar la primera sede y al menos una cancha.' : undefined} /></div>
      {initial && <p className="mt-5 text-base leading-6 text-[#605E64]">Cuenta y email completos · Pendientes: club, plan y sede/canchas. Todavía no se creó un club.</p>}
    </> : failed ? <p role="alert" className="mt-5 text-[#AA3030]">No pudimos recuperar el progreso. Intentá de nuevo.</p> : <p role="status" className="mt-5 text-[#605E64]">Consultando tu progreso…</p>}
    {error && <p role="alert" className="mt-4 text-[#AA3030]">{error}</p>}
    <div className="mt-auto flex flex-col gap-2 pt-8">
      {snapshot ? <Button type="button" className="h-12" onClick={onContinue}>{label}</Button> : failed ? <Button type="button" className="h-12" onClick={() => setAttempt(value => value + 1)}>Reintentar</Button> : null}
      <Button type="button" variant="secondary" className="h-12" onClick={onClose}>Volver</Button>
    </div>
  </AuthScreen>
}
