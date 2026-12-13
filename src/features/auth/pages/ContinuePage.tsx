import { useEffect } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ROUTES } from '@/lib/constants'
import { AUTH_COPY, continueMessage } from '@/features/auth/auth-copy'
import { AuthScreen } from '@/features/auth/components/AuthScreen'
import { useAuth } from '@/context/AuthContext'
import { accessChoices, destinationPath, guardRedirect } from '@/features/auth/access-destination'
import person from '@/assets/auth/person.svg?url'
import club from '@/assets/auth/club.svg?url'
import { ArrowForwardIcon } from '@/components/icons/TournamentCardIcons'
import alertError from '@/assets/auth/alert-error.svg?url'
import alertWarning from '@/assets/auth/alert-warning.svg?url'
import { Button } from '@/components/ui/button'

export function ContinuePage() {
  const { user, destination, chooseContext, retryValidation, logout } = useAuth()
  const [params] = useSearchParams()
  const reason = destination?.kind === 'continue' ? destination.reason : 'unavailable'
  const message = continueMessage(reason)
  const navigate = useNavigate()
  const location = useLocation()
  const choices = accessChoices(user?.accessContexts).filter(choice => !user?.pendingPlayerProfile || !user.accessContexts?.some(context => context.activity === 'CLUB') || choice.activity !== 'PLAYER')
  const account = params.get('account') === '1'
  choices.sort((a, b) => Number(a.activity !== 'PLAYER') - Number(b.activity !== 'PLAYER'))
  useEffect(() => {
    if (!account && reason === 'multiple-activities' && choices.length === 1 && chooseContext(choices[0].key)) {
      const choice = choices[0]
      navigate(choice.destination.kind === 'continue' ? ROUTES.registerClub : destinationPath('web', choice.destination), { replace: true })
    }
  }, [account, reason, choices.map(choice => choice.key).join('|'), chooseContext, navigate])
  const origin = typeof location.state?.origin === 'string' ? location.state.origin : null
  const cancel = () => {
    if (origin && destination && destination.kind !== 'continue' && guardRedirect('web', destination, origin) === null) navigate(origin, { replace: true })
    else if (destination && destination.kind !== 'continue') navigate(destinationPath('web', destination), { replace: true })
    else navigate('/auth/continue', { replace: true })
  }
  const originLost = account && !!origin && (!destination || destination.kind === 'continue' || guardRedirect('web', destination, origin) !== null)
  if (originLost || reason === 'unavailable' && destination?.kind === 'continue') return <AuthScreen identity>
    <h1 className="text-2xl font-semibold leading-8">{choices.length ? 'Elegí una actividad disponible' : 'Tu acceso no está disponible'}</h1>
    <div role="status" className={'mt-5 flex items-center gap-3 rounded-lg border p-3 ' + (choices.length ? 'border-[#fce1b3] bg-[#fef5e7]' : 'border-[#e7e7e8] bg-[#f7f7f7]')}>
      <img className="shrink-0" src={choices.length ? alertWarning : alertError} alt="" width={20} height={20} /><div><p className="text-sm font-semibold">{choices.length ? 'No podés volver al contexto anterior' : 'No tenés una actividad habilitada'}</p>
      <p className="mt-0.5 text-xs leading-4 text-[#605e64]">{choices.length ? 'Revisamos tus permisos actuales. Podés continuar con una actividad disponible.' : 'La cuenta no tiene un contexto con permiso para continuar. Cambiar de actividad no habilita el acceso.'}</p></div>
    </div>
    {choices.length > 0 && <p className="mt-5 text-base leading-6 text-[#605e64]">Si tenés un registro pendiente, retomá el primer paso incompleto.</p>}
    <div className="mt-auto flex flex-col gap-2 pt-8">{choices.map(choice => <Button key={choice.key} type="button" className="h-12" onClick={() => { if (chooseContext(choice.key)) navigate(choice.destination.kind === 'continue' ? ROUTES.registerClub : destinationPath('web', choice.destination), { replace: true }) }}>{choice.activity === 'PLAYER' ? 'Como jugador' : 'Administrar mi club'}</Button>)}
      <Button type="button" variant={choices.length ? 'secondary' : 'primary'} className="h-12" onClick={() => logout()}>Volver al acceso</Button></div>
  </AuthScreen>
  if (choices.length > 1 && (reason === 'multiple-activities' || account)) return <AuthScreen identity>
    <h1 className="text-2xl font-semibold leading-8">Elegí cómo continuar</h1>
    <p className="mt-3 text-base leading-6 text-[#605e64]">Podés alternar entre ambas actividades con la misma cuenta.</p>
    <div className="mt-8 flex flex-col gap-4">
      {choices.map(choice => <button key={choice.key} type="button" className="flex min-h-[120px] items-center gap-3 rounded-xl border border-[#e7e7e8] p-4 text-left" onClick={() => {
        if (!chooseContext(choice.key)) return
        navigate(choice.destination.kind === 'continue' ? ROUTES.registerClub : destinationPath('web', choice.destination), { replace: true })
      }}>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#eef0c1]"><img src={choice.activity === 'PLAYER' ? person : club} alt="" width={24} height={24} /></span>
        <span className="min-w-0 flex-1"><span className="block text-lg font-semibold">{choice.activity === 'PLAYER' ? 'Como jugador' : 'Administrar mi club'}</span><span className="mt-1 block text-sm text-[#605e64]">{choice.activity === 'PLAYER' ? 'Torneos, partidos y resultados.' : 'Torneos y jugadores de tu club.'}</span></span><ArrowForwardIcon size={20} color="#929195" />
      </button>)}
    </div>
    <div className="mt-auto pt-8"><Button type="button" variant="ghost" className="h-12 w-full" onClick={() => account ? cancel() : logout()}>{account ? 'Cancelar' : 'Volver al acceso'}</Button></div>
  </AuthScreen>

  return (
    <AuthScreen>
      <h1 className="text-2xl font-semibold leading-8 text-[#120F18]">{message.title}</h1>
      {message.detail ? <p className="mt-3 text-base leading-6 text-[#605E64]">{message.detail}</p> : null}
      <div className="mt-8 flex flex-col gap-3">
        {reason === 'pending-setup' ? (
          <Button type="button" className="h-12 w-full rounded-lg" onClick={() => navigate(ROUTES.registerClub)}>
            {AUTH_COPY.continueRegistration}
          </Button>
        ) : null}
        <Button type="button" variant={reason === 'pending-setup' ? 'secondary' : 'primary'} className="h-12 w-full rounded-lg" onClick={retryValidation}>
          {AUTH_COPY.retry}
        </Button>
        <Button type="button" variant="secondary" className="h-12 w-full rounded-lg" onClick={() => logout()}>
          {AUTH_COPY.backToAccess}
        </Button>
      </div>
    </AuthScreen>
  )
}
