import invitationCheck from '@/assets/auth/invitation-check.svg?url'
import { AuthScreen } from '../components/AuthScreen'
import { RegistrationBanner } from '../components/RegistrationShell'
import { Button } from '@/components/ui/button'
import { rememberEnrollment, restoredEnrollment } from '../tournament-enrollment'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlayerPrivacyFields, PlayerPublicationChoice, TermsCheckbox, PLAYER_TERMS_VERSION, type AgeDeclaration } from '../components/PrivacyFields'
import { useRecovery } from '../use-recovery'
import type { RecoveryPurpose } from '../recovery-machine'
import { recoveryCopy } from '../recovery-copy'
import { retainInvitationProof, takeRecoveryProof } from '../recovery-proof'
import { Input } from '@/components/ui/input'
import { LoadingSpinner } from '@/components/ui/loading-spinner'
import { ButtonLoadingContent } from '@/components/ui/button-loading-content'
import court from '@/assets/auth/recovery/court.svg?url'
import logo from '@/assets/auth/logo.png'
import eye from '@/assets/auth/eye.svg?url'
import eyeOn from '@/assets/auth/eye-on.svg?url'
import success from '@/assets/auth/register-success.svg?url'
import errorIcon from '@/assets/auth/register-error.svg?url'
import infoIcon from '@/assets/auth/register-info.svg?url'
import './recovery.css'
import './auth-inputs.css'

export function RecoveryPage({ reset = false, purpose = 'recovery' }: { reset?: boolean; purpose?: RecoveryPurpose }) {
  // The wrapper is keyed by route; switching to email cannot retain an old proof.
  return <RecoveryForm key={purpose + '-' + reset} reset={reset} purpose={purpose} />
}
function RecoveryForm({ reset, purpose }: { reset: boolean; purpose: RecoveryPurpose }) {
  const invitation = purpose === 'invitation'
  const [token] = useState(() => reset ? takeRecoveryProof(invitation ? '/activate-player' : '/reset-password') : undefined)
  const { machine, state, blocked } = useRecovery('WEB', token, purpose)
  const copy = recoveryCopy(state, purpose)
  const navigate = useNavigate()
  const title = useRef<HTMLHeadingElement>(null)
  const [age, setAge] = useState<AgeDeclaration>('')
  const [requested, setRequested] = useState(false)
  const [ageError, setAgeError] = useState(false)
  const activatesInvitation = invitation && state.stage === 'password'
  const askAge = activatesInvitation && state.ageDeclaration !== 'MINOR'
  const [showLocal, setShowLocal] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [termsError, setTermsError] = useState(false)
  const [visible, setVisible] = useState<Record<string, boolean>>({})
  const [height, setHeight] = useState(() => window.visualViewport?.height ?? window.innerHeight)
  const [keyboard, setKeyboard] = useState(false)
  useEffect(() => {
    const resize = () => { setHeight(window.visualViewport?.height ?? window.innerHeight); setKeyboard(window.innerHeight - (window.visualViewport?.height ?? window.innerHeight) > 100) }
    window.visualViewport?.addEventListener('resize', resize)
    return () => window.visualViewport?.removeEventListener('resize', resize)
  }, [])
  useEffect(() => { title.current?.focus() }, [state.stage])
  const leave = (path: string) => {
    if (invitation && state.stage === 'password' && showLocal) { setShowLocal(false); return }
    machine.cancel()
    const enrollment = path === '/login' && !invitation ? restoredEnrollment('recovery') : null
    if (enrollment) rememberEnrollment('recovery', null)
    navigate(enrollment ? '/login?' + new URLSearchParams({ returnUrl: enrollment }) : path, { replace: true })
  }
  const submit = async () => {
    if (state.stage === 'success') return leave('/login')
    if (state.stage === 'invalid') return leave(invitation ? '/request-player-invitation' : '/forgot-password')
    if (askAge && !age) setAgeError(true)
    if (invitation && state.stage === 'password' && !accepted) setTermsError(true)
    if ((askAge && !age) || (invitation && state.stage === 'password' && !accepted)) return
    await machine.run(activatesInvitation ? {
      termsVersion: PLAYER_TERMS_VERSION, ageDeclaration: askAge ? age : 'MINOR', publicationRequested: requested,
    } : undefined)
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
  }
  const keys = state.stage === 'request' ? ['email'] as const : state.stage === 'password' ? ['password', 'confirmPassword'] as const : []
  const waiting = !invitation && state.busy && (state.stage === 'request' || state.stage === 'password')
  const requestError = !invitation && state.stage === 'request' && !!state.notice
  const saveError = !invitation && state.stage === 'password' && !!state.notice
  const validation = !invitation && state.stage === 'password' && Object.values(state.errors).some(Boolean)
  const mismatch = validation && !state.errors.password && !!state.errors.confirmPassword && !!state.fields.confirmPassword
  const displayTitle = waiting ? (state.stage === 'request' ? 'Estamos enviando la solicitud…' : 'Estamos guardando tu contraseña…') : requestError ? 'No pudimos enviar la solicitud' : saveError ? 'No pudimos guardar tu contraseña' : copy.title
  const busyLabel = state.stage === 'request' ? 'Enviando…' : state.stage === 'password' ? 'Guardando…' : state.stage === 'cleanup' ? 'Cerrando sesión…' : 'Verificando enlace…'
  if (invitation && state.stage === 'invalid') return <AuthScreen identity>
    <h1 className="text-2xl font-semibold leading-8">Esta invitación no está disponible</h1>
    <p className="mt-5 text-base leading-6 text-[#605E64]">El enlace no está disponible para activar tu cuenta.</p>
    <div className="mt-5 rounded-lg border border-[#F5D58B] bg-[#FFF8E6] p-3"><strong className="text-sm">Usá el mismo email</strong><p className="mt-1 text-xs text-[#605E64]">Ingresá con el mismo email que compartiste con tu club.</p></div>
    <div className="mt-auto flex flex-col gap-2 pt-8"><Button type="button" className="h-12" onClick={() => leave('/login')}>Ir al acceso</Button><Button type="button" variant="secondary" className="h-12" onClick={() => leave('/request-player-invitation')}>Solicitar otra invitación</Button></div>
  </AuthScreen>
  if (invitation && state.stage === 'password' && !showLocal) return <AuthScreen identity>
    <h1 className="text-2xl font-semibold leading-8">Tu perfil ya está en PadelCheck</h1>
    <p className="mt-5 text-base leading-6 text-[#605E64]">Tu club creó tu perfil para gestionar tu participación.</p>
    <div className="mt-5"><RegistrationBanner tone="info" icon={invitationCheck} title="Conservá tu recorrido" detail="Ingresá con Google usando el mismo email de la invitación para activar tu cuenta." /></div>
    <p className="mt-5 text-base leading-6 text-[#605E64]">Si necesitamos verificar tu correo, te enviaremos un enlace. No es obligatorio crear una contraseña al activar con Google.</p>
    <div className="mt-auto flex flex-col gap-2 pt-8">
      <Button type="button" className="h-12" onClick={() => { if (token) retainInvitationProof(token); navigate('/login', { state: { fromInvitation: true } }) }}>Ir al acceso</Button>
      <Button type="button" variant="secondary" className="h-12" onClick={() => { machine.cancel(); window.history.length > 1 ? navigate(-1) : navigate('/login', { replace: true }) }}>Volver</Button>
      <button type="button" className="min-h-11 text-sm underline" onClick={() => setShowLocal(true)}>Continuar con contraseña</button>
    </div>
  </AuthScreen>
  return <main className="password-recovery" style={{ height }}>
    <div className="recovery-shell">
      <div className={`recovery-brand ${keyboard ? 'with-keyboard' : ''}`}><img className="recovery-court" src={court} alt="" /><img className="recovery-logo" src={logo} alt="Padel Check" /></div>
      <form noValidate className="recovery-surface" onSubmit={event => { event.preventDefault(); void submit() }}>
        <div className="recovery-content">
          <h1 ref={title} tabIndex={-1}>{displayTitle}</h1>
          {copy.detail && !waiting && !requestError && !saveError && !validation && <p>{copy.detail}</p>}
          {waiting && <div role="status" className="recovery-banner recovery-info"><LoadingSpinner className="size-[24px] p-[3px]" /><div><strong>{state.stage === 'request' ? 'Un momento…' : 'Guardado en curso'}</strong><p>{state.stage === 'request' ? 'No hace falta enviarla otra vez. El acceso a tu cuenta todavía no está habilitado.' : 'Esperá a que terminemos. El enlace no debe enviarse de nuevo.'}</p></div></div>}
          {!invitation && state.stage === 'sent' && <><div className="recovery-banner recovery-info"><img src={success} className="recovery-info-icon" alt="" /><div><strong>Si hay una cuenta con ese email</strong><p>Te enviamos un enlace de un solo uso para crear o restablecer tu contraseña.</p></div></div><p>Revisá spam. Si también perdiste acceso al buzón, no podés recuperar la cuenta por este medio.</p></>}
          {!invitation && state.stage === 'invalid' && <div className="recovery-banner recovery-warning"><img src={infoIcon} className="recovery-neutral-icon" alt="" /><div><strong>Solicitá uno nuevo</strong><p>Pedí un enlace de recuperación desde el acceso.</p></div></div>}
          {validation && <div role="alert" className="recovery-banner recovery-notice"><img src={errorIcon} className="recovery-neutral-icon" alt="" /><div><strong>{mismatch ? 'Las contraseñas no coinciden' : 'Revisá la contraseña'}</strong><p>{mismatch ? 'Revisá la confirmación para guardar tu contraseña.' : 'La contraseña es obligatoria y debe tener al menos 8 caracteres. Confirmá el mismo valor.'}</p></div></div>}
          {invitation && state.notice && <div role="alert" className="recovery-invitation-notice"><strong>{state.notice}</strong><p>{state.retryAt > Date.now() ? 'Intentá de nuevo cuando termine el límite indicado por el servidor.' : state.stage === 'request' ? 'Intentá de nuevo en unos minutos.' : 'Intentá de nuevo.'}</p></div>}
          {!invitation && state.notice && !waiting && <div role="alert" className="recovery-banner recovery-notice"><img src={errorIcon} className="recovery-neutral-icon" alt="" /><div><strong>{requestError ? 'Intentá de nuevo en unos minutos' : saveError ? 'Intentá nuevamente' : state.notice}</strong><p>{state.retryAt > Date.now() ? 'Intentá de nuevo cuando termine el límite indicado por el servidor.' : requestError ? 'No se modificó tu contraseña. Podés volver a enviar la solicitud.' : saveError ? 'Si el enlace dejó de estar disponible, vas a poder pedir uno nuevo.' : 'Intentá de nuevo.'}</p></div></div>}
          {state.stage === 'success' && !invitation && <div role="status" className="recovery-success"><img src={success} alt="" /><div><strong>Dos formas de ingresar</strong><p>Podés usar tu email y contraseña. Si vinculaste Google, también sigue disponible.</p></div></div>}
          {!waiting && keys.map(key => {
            const label = key === 'email' ? 'Email' : key === 'password' ? 'Nueva contraseña' : 'Confirmar contraseña'
            return <div className="recovery-field" key={key}><label htmlFor={key}>{label}</label><div className="relative"><Input id={key} value={state.fields[key]} disabled={state.busy}
              autoComplete={key === 'email' ? 'email' : 'new-password'} type={key === 'email' ? 'email' : visible[key] ? 'text' : 'password'}
              maxLength={key === 'email' ? 254 : undefined} placeholder={key === 'email' ? 'nombre@correo.com' : ''}
              aria-required="true" aria-invalid={!!state.errors[key]} aria-describedby={state.errors[key] ? `${key}-error` : key === 'password' && copy.help && !requestError && !saveError && !validation ? 'password-help' : undefined}
              className={`recovery-input text-sm ${invitation ? '' : 'auth-touch-field'} ${state.errors[key] ? 'recovery-input-error' : ''} ${key !== 'email' ? 'pr-14' : ''}`} onChange={event => machine.setField(key, event.target.value)} />
              {key !== 'email' && <button type="button" className="recovery-eye" aria-label={`${visible[key] ? 'Ocultar' : 'Mostrar'} ${label.toLowerCase()}`} onClick={() => setVisible(v => ({ ...v, [key]: !v[key] }))}><img src={visible[key] ? eyeOn : eye} alt="" /></button>}</div>
              {state.errors[key] && <p role="alert" className="recovery-error" id={`${key}-error`}>{state.errors[key]}</p>}
            </div>
          })}
          {askAge && <PlayerPrivacyFields age={age} setAge={value => { setAge(value); setAccepted(false) }} setRequested={setRequested}
            disabled={state.busy} error={ageError && !age ? 'Seleccioná una opción.' : undefined} />}
          {invitation && state.stage === 'password' && <TermsCheckbox adultNotice={askAge && age === 'ADULT'} checked={accepted} onChange={setAccepted} disabled={state.busy} />}
          {activatesInvitation && <PlayerPublicationChoice age={askAge ? age : 'MINOR'} requested={requested} setRequested={setRequested} disabled={state.busy} />}
          {invitation && state.stage === 'password' && termsError && !accepted && <p role="alert">Aceptá las Condiciones del Servicio para continuar.</p>}
          {copy.help && !waiting && !requestError && !saveError && !validation && <p id="password-help">{copy.help}</p>}
          <span className="sr-only" role="status">{state.busy && !waiting ? busyLabel : ''}</span>
        </div>
        <div className="recovery-actions" hidden={waiting}>
          {copy.action && <button type="submit" disabled={blocked || state.stage === 'inspect'} aria-busy={state.busy} aria-label={state.busy ? busyLabel : saveError ? 'Reintentar' : copy.action} className="recovery-primary"><ButtonLoadingContent loading={state.busy}>{saveError ? 'Reintentar' : copy.action}</ButtonLoadingContent></button>}
          {saveError && <button type="button" className="recovery-secondary" onClick={() => leave('/forgot-password')}>Pedir nuevo enlace</button>}
          {state.stage !== 'success' && !saveError && <button type="button" className={!invitation && state.stage === 'sent' ? 'recovery-primary' : 'recovery-secondary'} onClick={() => leave('/login')}>Volver al acceso</button>}
          {state.stage === 'request' && !invitation && <button type="button" className="recovery-secondary" onClick={() => leave('/request-player-invitation')}>Solicitar invitación del club</button>}
        </div>
      </form>
    </div>
  </main>
}
