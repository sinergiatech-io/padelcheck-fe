import { Link } from 'react-router-dom'
import { GoogleEntry } from './GoogleJourney'
import type { AccessActivity } from '../api/google'

export function RegistrationMethod({ intent, returnPath, onEmail }: { intent: AccessActivity; returnPath: string | null; onEmail: () => void }) {
  const player = intent === 'PLAYER'
  const login = `/login${returnPath ? `?returnUrl=${encodeURIComponent(returnPath)}` : ''}`
  return <div className="flex min-h-0 flex-1 flex-col overflow-auto px-4 pb-[58px] pt-8">
    <h1 tabIndex={-1} className="text-2xl font-semibold leading-8">{player ? 'Registrarme como jugador' : 'Registrar mi club'}</h1>
    <p className="mt-4 text-base leading-6 text-[#605E64]">{player ? 'Creá tu cuenta para jugar torneos y seguir tus resultados.' : 'Creá tu cuenta. Después configurás tu club, el plan y la primera sede.'}</p>
    <div className="mt-auto flex flex-col gap-4 pt-8">
      <button type="button" onClick={onEmail} className="h-12 rounded-lg bg-[#C9CF38] text-sm font-medium">Registrarme con email</button>
      <div className="flex h-6 items-center gap-3" aria-hidden="true"><span className="h-px flex-1 bg-[#B6B5B7]"/><span className="text-[#605E64]">o</span><span className="h-px flex-1 bg-[#B6B5B7]"/></div>
      <GoogleEntry intent={intent} returnPath={returnPath} />
      <div className="flex min-h-11 items-center justify-center gap-2 text-sm font-medium"><span className="text-[#605E64]">¿Ya tenés cuenta?</span><Link className="flex min-h-11 items-center underline" to={login}>Iniciar sesión</Link></div>
    </div>
  </div>
}
