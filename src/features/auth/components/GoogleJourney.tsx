import { InvitationActivationResult, InvitationAccountUnavailable } from './InvitationActivationResult'
import { PlayerPrivacyFields, PlayerPublicationChoice, TermsCheckbox, PLAYER_TERMS_VERSION, type AgeDeclaration } from './PrivacyFields'

import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { parseCatalog, type Category } from '@/features/club/category-policy/category-policy'
import { useAuth } from '@/context/AuthContext'
import { fetchCurrentUser } from '../api/me'
import { accessChoices } from '../access-destination'
import type { AuthPrincipal } from '@/types/auth'
import { API_BASE, ROUTES } from '@/lib/constants'
import { ApiError, createApiClient } from '@/lib/http-client'
import { Button } from '@/components/ui/button'
import { ButtonLoadingContent } from '@/components/ui/button-loading-content'
import { AuthScreen } from './AuthScreen'
import { ClubContinuation } from './ClubContinuation'
import activityCheck from '@/assets/club-events/banner-check.svg?url'
import { GoogleProviderButton } from './GoogleProviderButton'
import { GoogleEntryStatus, type EntryStatus } from './GoogleEntryStatus'
import { RegistrationBanner } from './RegistrationShell'
import {
  addAccountActivity, confirmGoogleEmail, exchangeGoogleIdentity, resolveGoogleContinuation,
  type AccessActivity, type GoogleAuthResponse, type GoogleContinuation,
} from '../api/google'
import { currentSessionGeneration } from '../session-generation'
import { rememberGoogleClubDraft } from '@/features/club-onboarding/google-club-draft'
import person from '@/assets/auth/person.svg?url'
import club from '@/assets/auth/club.svg?url'
import spinner from '@/assets/ui/button-spinner.svg?url'
import { GoogleIdentityScreen } from './GoogleIdentityScreen'
import { googleRestartPath, rememberGoogleRestart } from './google-restart'
import { NativeSelect } from '@/components/ui/native-select'

const unauthenticated = createApiClient({ baseUrl: API_BASE, getToken: () => null })

let emailProof: string | undefined
if (typeof window !== 'undefined' && window.location.pathname === '/auth/google/verify-email') {
  const values = new URLSearchParams(window.location.search).getAll('token')
  emailProof = values.length === 1 ? values[0] : ''
  window.history.replaceState(window.history.state, '', '/auth/google/verify-email')
}

interface JourneyState {
  busy: boolean
  error?: string
  errorCode?: string
  response?: GoogleAuthResponse
  success?: string
  operation?: 'link' | 'send' | 'verify'
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.kind === 'timeout') {
    return 'La validación tardó demasiado. Volvé a intentar en unos momentos.'
  }
  switch (error instanceof ApiError ? error.code : undefined) {
    case 'AUTH_EMAIL_OWNERSHIP_EXPIRED': return 'El enlace venció. Volvé al acceso para solicitar otro.'
    case 'AUTH_EMAIL_OWNERSHIP_USED': return 'Este enlace ya se usó. Volvé al acceso para continuar.'
    case 'AUTH_EMAIL_OWNERSHIP_INVALID': return 'El enlace de verificación no es válido.'
    case 'AUTH_GOOGLE_INVALID_TOKEN':
    case 'AUTH_CONTINUATION_INVALID': return 'Tu acceso venció. Volvé a iniciar sesión con Google.'
    case 'AUTH_ACCOUNT_BLOCKED': return 'Tu cuenta está bloqueada.'
    case 'AUTH_ACCOUNT_UNAVAILABLE': return 'Tu cuenta no está disponible.'
    case 'AUTH_RATE_LIMITED': return 'Hiciste demasiados intentos. Esperá un momento y volvé a probar.'
    case 'AUTH_ACTIVITY_CONFLICT': return 'Esta actividad o identidad ya está vinculada.'
    default: return 'No pudimos continuar. Revisá tu conexión e intentá de nuevo.'
  }
}

function useGoogleJourney() {
  const [state, setState] = useState<JourneyState>({ busy: false })
  const request = useRef<AbortController>()
  const lastAction = useRef<(() => void)>()
  const resultGeneration = useRef<number>()
  const { login, entryPath } = useAuth()
  const navigate = useNavigate()
  useEffect(() => () => request.current?.abort(), [])

  const proceed = (response: GoogleAuthResponse, confirmedClub = false) => {
    if (resultGeneration.current !== currentSessionGeneration()) {
      setState({ busy: false, error: "Tu sesión cambió. Volvé al acceso para continuar." })
      return
    }
    if (response.outcome === 'SESSION') {
      if (!login(response.accessToken, response.context, response.expiresIn)) return
      navigate(response.context.platformRole === 'SUPER_ADMIN' ? '/owner'
        : entryPath(response.context, response.returnPath), { replace: true })
    } else if (response.continuation.purpose === 'COMPLETE_CLUB_ONBOARDING') {
      if (!confirmedClub && !(window.location.pathname === '/auth/continue' && new URLSearchParams(window.location.search).get('account') === '1')) { setState({ busy: false, response }); return }
      const { token, expiresIn, progress } = response.continuation
      if (!progress.onboardingSessionId || !rememberGoogleClubDraft(progress.onboardingSessionId, token, expiresIn)) {
        setState({ busy: false, response, error: 'No pudimos guardar la continuación de tu club.' })
        return
      }
      navigate(ROUTES.registerClub, { replace: true })
    } else setState({ busy: false, response })
  }

  const run = (
    send: (signal: AbortSignal) => Promise<GoogleAuthResponse>,
    label?: string,
    repeatable = true,
    operation?: 'link' | 'send' | 'verify',
  ) => {
    if (request.current && !request.current.signal.aborted) return
    const controller = new AbortController()
    request.current = controller
    lastAction.current = repeatable ? () => run(send, label, repeatable, operation) : undefined
    const generation = currentSessionGeneration()
    setState(current => ({ ...current, busy: true, error: undefined, errorCode: undefined, operation }))
    void send(controller.signal).then(response => {
      if (controller.signal.aborted || generation !== currentSessionGeneration()) return
      lastAction.current = undefined
      resultGeneration.current = generation
      const success = label
        ?? (response.identityChange === 'GOOGLE_LINKED' ? 'Cuenta vinculada'
          : response.identityChange === 'ACCOUNT_ACTIVATED' ? 'Cuenta activada' : undefined)
      if (success) setState({ busy: false, response, success, operation })
      else proceed(response)
    }).catch(error => {
      if (!controller.signal.aborted && generation === currentSessionGeneration()) {
        setState(current => ({ ...current, busy: false, error: errorMessage(error), errorCode: error instanceof ApiError ? error.code : undefined }))
      }
    }).finally(() => {
      if (request.current === controller) {
        request.current = undefined
        if (!controller.signal.aborted) setState(current => current.busy ? { ...current, busy: false } : current)
      }
    })
  }
  const close = () => {
    request.current?.abort()
    request.current = undefined
    lastAction.current = undefined
    resultGeneration.current = undefined
    setState({ busy: false })
  }
  const showActivation = (response: GoogleAuthResponse) => setState({ busy: false, response, success: 'Cuenta activada' })
  return { state, run, close, proceed, showActivation, retry: lastAction.current }
}

type Journey = ReturnType<typeof useGoogleJourney> & { fromInvitation?: boolean }

export function GoogleEntry({ intent, returnPath, disabled = false, fromInvitation = false }: {
  intent?: AccessActivity; returnPath?: string | null; disabled?: boolean; fromInvitation?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [entryStatus, setEntryStatus] = useState<EntryStatus>()
  const [providerKey, setProviderKey] = useState(0)
  const navigate = useNavigate()
  const dialog = useRef<HTMLDialogElement>(null)
  const journey = { ...useGoogleJourney(), fromInvitation }
  const close = () => {
    journey.close()
    setOpen(false)
    setEntryStatus(undefined)
    setProviderKey(value => value + 1)
  }
  useEffect(() => {
    if (open && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [open])
  return (
    <>
      <GoogleProviderButton key={providerKey} focusOnReady={providerKey > 0} disabled={disabled} onOpening={() => { setEntryStatus('opening'); setOpen(true) }} onFailure={() => { setEntryStatus('network'); setOpen(true) }} onCredential={idToken => {
        setEntryStatus(undefined)
        setOpen(true)
        rememberGoogleRestart(intent, returnPath)
        journey.run(signal => exchangeGoogleIdentity({ idToken, intent, returnPath: returnPath ?? undefined }, signal),
          undefined, fromInvitation)
      }} />
      {open && <dialog ref={dialog} className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-auto bg-[#120F18]"
        aria-label="Continuar con Google" onCancel={event => { event.preventDefault(); close() }}>
        {entryStatus ? <GoogleEntryStatus status={entryStatus} onClose={close} onHelp={() => setEntryStatus('popup')} /> : <GoogleJourneyScreen journey={journey} onClose={close} onExpired={() => { close(); navigate(`/login${returnPath ? `?returnUrl=${encodeURIComponent(returnPath)}` : ''}`) }} />}
      </dialog>}
    </>
  )
}

export function GoogleVerifyEmailPage() {
  const navigate = useNavigate()
  const [proof, setProof] = useState(() => emailProof ?? '')
  const [hadProof] = useState(() => !!emailProof)
  const journey = useGoogleJourney()
  useEffect(() => {
    emailProof = undefined
    if (!proof) return
    let cancelled = false
    queueMicrotask(() => {
      if (cancelled) return
      journey.run(signal => confirmGoogleEmail(proof, signal), "Email confirmado", true, 'verify')
      setProof("")
    })
    return () => { cancelled = true }
  // Confirm the ownership proof once per link, including when React remounts effects in development.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proof])
  return !proof && !journey.state.busy && !journey.state.response && !journey.state.error && !hadProof ? <GoogleIdentityScreen status="verifyInvalid" onClose={() => navigate(ROUTES.login, { replace: true })} onPrimary={() => navigate(googleRestartPath(), { replace: true })} /> : <GoogleJourneyScreen journey={journey} onClose={() => navigate(ROUTES.login, { replace: true })} />
}


function GoogleJourneyScreen({ journey, onClose, onExpired = onClose }: { journey: Journey; onClose: () => void; onExpired?: () => void }) {
  const { state: { response, error }, retry } = journey
  if (error && !response && !retry && (journey.state.errorCode === 'AUTH_GOOGLE_INVALID_TOKEN' || journey.state.errorCode === 'AUTH_CONTINUATION_INVALID')) return <GoogleEntryStatus status="expired" onClose={onExpired} />
  if (error && !response && !retry && !journey.state.errorCode) return <GoogleEntryStatus status="network" onClose={onClose} />
  return <GoogleJourneyContent journey={journey} onClose={onClose} />
}

function GoogleJourneyContent({ journey, onClose }: { journey: Journey; onClose: () => void }) {
  const { state: { response, busy, error, success }, run, proceed, retry } = journey
  const continuation = !success && response?.outcome === 'CONTINUATION' ? response.continuation : undefined
  const profile = continuation?.purpose === 'COMPLETE_PLAYER_PROFILE' ? continuation : undefined
  const navigate = useNavigate()
  const [showPlayerFields, setShowPlayerFields] = useState(false)
  const [showActivation, setShowActivation] = useState(false)
  const playerName = [profile?.progress.givenName, profile?.progress.familyName].filter(Boolean).join(' ')
  const reviewProfile = !!profile && !showPlayerFields
  const heading = useRef<HTMLHeadingElement>(null)
  const send = (action: 'SEND_EMAIL_OWNERSHIP' | 'LINK_GOOGLE_ACCOUNT') => {
    if (continuation) run(signal => resolveGoogleContinuation(continuation.token, { action }, signal), undefined, true, action === 'LINK_GOOGLE_ACCOUNT' ? 'link' : 'send')
  }
  const emailSent = continuation?.progress.allowedActions.includes('CONFIRM_EMAIL_OWNERSHIP')
  let title = success ?? (busy ? 'Estamos validando tu acceso…' : error ? 'No pudimos continuar' : 'Enlace no disponible')
  let detail: string | undefined
  let primary = success && response ? { label: 'Continuar', action: () => {
    if (response.identityChange === 'ACCOUNT_ACTIVATED') setShowActivation(true)
    else proceed(response)
  } } : undefined
  if (continuation?.purpose === 'LINK_GOOGLE_ACCOUNT') {
    title = 'Tu cuenta, como siempre'
    detail = 'Google confirmó tu email. Continuá para vincular este acceso a tu cuenta de PadelCheck.'
    primary = { label: 'Vincular y continuar', action: () => send('LINK_GOOGLE_ACCOUNT') }
  }
  if (continuation?.purpose === 'EMAIL_VERIFICATION_REQUIRED') {
    title = emailSent ? 'Revisá tu email' : 'Confirmá tu email'
    detail = emailSent ? 'Te enviamos un enlace de un solo uso. Abrilo para continuar.'
      : 'Para continuar con esta cuenta de Google, necesitamos verificar tu correo.'
    primary = { label: emailSent ? 'Reenviar enlace' : 'Enviar enlace', action: () => send('SEND_EMAIL_OWNERSHIP') }
  }
  if (continuation?.purpose === 'SELECT_ACTIVITY') {
    title = 'Elegí tu perfil'
    detail = 'Seleccioná la opción que mejor te represente'
  }
  if (continuation?.purpose === 'COMPLETE_CLUB_ONBOARDING') {
    title = 'Sigamos con tu club'
    detail = 'El siguiente paso es completar los datos del club.'
    primary = { label: 'Completar datos del club', action: () => { if (response) proceed(response, true) } }
  }
  if (profile) {
    title = reviewProfile ? 'Completá tu perfil de jugador' : 'Completá tus datos deportivos'
    detail = reviewProfile ? 'Faltan tus datos deportivos para completar el registro.' : undefined
    if (reviewProfile) primary = { label: 'Completar datos deportivos', action: () => setShowPlayerFields(true) }
  }
  useEffect(() => { heading.current?.focus() }, [title])
  if (continuation?.purpose === 'COMPLETE_CLUB_ONBOARDING' && continuation.progress.onboardingSessionId && response) {
    return <ClubContinuation error={error} sessionId={continuation.progress.onboardingSessionId} token={continuation.token} onContinue={() => proceed(response, true)} onClose={onClose} />
  }

  const validating = busy && !continuation && !primary
  const operation = journey.state.operation
  const code = journey.state.errorCode
  const identityStatus = code === 'AUTH_ACCOUNT_BLOCKED' || code === 'AUTH_ACCOUNT_UNAVAILABLE' ? undefined
    : code === 'AUTH_LINK_EMAIL_MISMATCH' ? 'different'
    : operation === 'verify' && error ? code === 'AUTH_EMAIL_OWNERSHIP_EXPIRED' ? 'verifyExpired'
      : code === 'AUTH_EMAIL_OWNERSHIP_USED' ? 'verifyUsed'
      : code === 'AUTH_EMAIL_OWNERSHIP_INVALID' ? 'verifyInvalid' : 'verifyTransient'
    : operation === 'verify' && busy ? 'verifyProgress'
    : operation === 'verify' && success ? 'verifySuccess'
    : operation === 'link' && busy ? 'linking'
    : operation === 'link' && error ? code === 'AUTH_CONTINUATION_INVALID' ? 'verifyExpired' : 'linkerror'
    : success === 'Cuenta vinculada' ? 'linked'
    : operation === 'send' && busy ? 'verifySending'
    : operation === 'send' && error ? code === 'AUTH_CONTINUATION_INVALID' ? 'verifyExpired' : 'verifyError'
    : continuation?.purpose === 'LINK_GOOGLE_ACCOUNT' ? 'link'
    : continuation?.purpose === 'EMAIL_VERIFICATION_REQUIRED' ? emailSent ? 'verifyWait' : 'external'
    : undefined
  if (identityStatus) return <GoogleIdentityScreen status={identityStatus} email={continuation?.progress.emailHint}
    onClose={onClose} onPrimary={() => {
      if (identityStatus === 'link') send('LINK_GOOGLE_ACCOUNT')
      else if (identityStatus === 'external' || identityStatus === 'verifyWait') send('SEND_EMAIL_OWNERSHIP')
      else if (identityStatus === 'linkerror' || identityStatus === 'verifyError' || identityStatus === 'verifyTransient') retry?.()
      else if (identityStatus === 'verifyInvalid' || identityStatus === 'verifyExpired') navigate(googleRestartPath(), { replace: true })
      else if (response && identityStatus === 'verifySuccess' && response.identityChange === 'ACCOUNT_ACTIVATED') journey.showActivation(response)
      else if (response) proceed(response)
    }} />

  if (journey.fromInvitation && busy && !response) return <AuthScreen identity>
    <h1 className="text-2xl font-semibold leading-8">Estamos validando tu acceso…</h1>
    <div className="mt-5"><RegistrationBanner title="Validando tu identidad" detail="Esperá mientras comprobamos tu acceso y tu invitación." tone="info" clock /></div>
    <div className="flex min-h-28 flex-1 items-center justify-center"><img src={spinner} alt="" width={40} height={40} className="animate-spin [animation-duration:800ms] motion-reduce:animate-none" /></div>
  </AuthScreen>
  if (journey.fromInvitation && error && !response && journey.state.errorCode !== 'AUTH_ACCOUNT_BLOCKED' && journey.state.errorCode !== 'AUTH_ACCOUNT_UNAVAILABLE') return <AuthScreen identity>
    <h1 className="text-2xl font-semibold leading-8">No pudimos activar tu cuenta</h1>
    <div className="mt-5"><RegistrationBanner title="Intentá nuevamente" detail={error} role="alert" /></div>
    <div className="mt-auto flex flex-col gap-2 pt-8">
      {retry && !journey.state.errorCode && <Button type="button" className="h-12" onClick={retry}>Reintentar</Button>}
      <Button type="button" variant={retry && !journey.state.errorCode ? 'secondary' : 'primary'} className="h-12" onClick={onClose}>Volver al acceso</Button>
    </div>
  </AuthScreen>
  if ((showActivation || success === 'Cuenta activada') && response?.identityChange === 'ACCOUNT_ACTIVATED') {
    return <InvitationActivationResult onContinue={() => proceed(response)} />
  }
  if (!busy && error && (journey.state.errorCode === 'AUTH_ACCOUNT_BLOCKED' || journey.state.errorCode === 'AUTH_ACCOUNT_UNAVAILABLE')) {
    return <InvitationAccountUnavailable onClose={onClose} />
  }
  return <AuthScreen identity>
    <h1 ref={heading} tabIndex={-1} className={continuation?.purpose === 'SELECT_ACTIVITY' ? 'text-[28px] font-semibold leading-8 outline-none' : 'text-2xl font-semibold leading-8 outline-none'}>{title}</h1>
    {validating && <>
      <div className="mt-5"><RegistrationBanner title="Comprobando tu identidad"
        detail="Esperá un momento. No hace falta iniciar el acceso otra vez." tone="info" clock /></div>
      <div className="flex min-h-28 flex-1 items-center justify-center">
        <img src={spinner} alt="" width={40} height={40}
          className="animate-spin [animation-duration:800ms] motion-reduce:animate-none" />
      </div>
    </>}
    {detail && <p className="mt-4 text-base leading-6 text-[#605E64]">{detail}</p>}
    {error && <p role="alert" className="mt-4 rounded-lg border border-[#FAC5C5] bg-[#FDECEC] p-3 text-sm text-[#AA3030]">{error}</p>}
    {continuation?.purpose === 'COMPLETE_CLUB_ONBOARDING' && <>
      <div className="mt-5"><RegistrationBanner title="Identidad y email confirmados" detail="No necesitás crear una contraseña para continuar con Google." tone="success" /></div>
      <p className="mt-5 text-base leading-6 text-[#605E64]">Cuenta y email completos · Pendientes: club, plan y sede/canchas. Todavía no se creó un club.</p>
    </>}
    {reviewProfile && <>
      <div className="mt-5"><RegistrationBanner title="Identidad confirmada" detail={profile.progress.emailHint ?? undefined} tone="success" /></div>
      <p className="mt-5 text-base leading-6 text-[#605E64]">Usamos únicamente tus datos guardados. Revisá tu nombre, rama y categoría en el siguiente paso.</p>
    </>}
    {!profile && continuation?.purpose !== 'COMPLETE_CLUB_ONBOARDING' && continuation?.progress.emailHint && <div className="mt-5 rounded-lg border border-[#BED4FF] bg-[#EAF1FB] p-3 text-sm">
      <p className="font-semibold">{continuation.purpose === 'LINK_GOOGLE_ACCOUNT' ? 'Mismo email acreditado' : 'Un paso para cuidar tu cuenta'}</p>
      <p className="mt-1 text-xs text-[#605E64]">{continuation.progress.emailHint}</p>
    </div>}
    {continuation?.purpose === 'LINK_GOOGLE_ACCOUNT' && <p className="mt-5 leading-6 text-[#605E64]">Conservás tu perfil, clubes e historial. También podés seguir usando tu contraseña.</p>}
    {continuation?.purpose === 'SELECT_ACTIVITY' && <div className="mt-8 grid gap-4">
      {([{ intent: 'PLAYER', label: 'Jugador', icon: person, copy: 'Torneos, partidos y resultados.' },
        { intent: 'CLUB', label: 'Administrador de club', icon: club, copy: 'Torneos y jugadores de tu club.' }] as const).map(item =>
          <button type="button" disabled={busy} key={item.intent} onClick={() =>
            run(signal => resolveGoogleContinuation(continuation.token, { action: 'SELECT_ACTIVITY', activity: item.intent }, signal))}
            className="flex min-h-[120px] items-center gap-3 rounded-lg border border-[#E7E7E8] bg-white p-4 text-left focus-visible:ring-2">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#EEF0C1]"><img src={item.icon} alt="" width={24} height={24} /></span>
            <span className="flex flex-1 flex-col gap-1"><strong>{item.label}</strong><span className="text-sm text-[#605E64]">{item.copy}</span></span>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M3 10h13M10 4l6 6-6 6" stroke="#929196" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>)}
    </div>}
    {profile && <div className={showPlayerFields ? 'flex flex-1 flex-col' : 'hidden'}>
      {playerName && <dl className="mt-6 rounded-lg border border-[#E7E7E8] bg-[#F7F7F7] p-3">
        <dt className="text-sm font-medium text-[#605E64]">Nombre y apellido</dt>
        <dd className="mt-1 break-words text-base font-medium">{playerName}</dd>
      </dl>}
      <GooglePlayerFields key={profile.token} progress={profile.progress} busy={busy} onBack={() => setShowPlayerFields(false)} submit={(gender, category, declarations) =>
        run(signal => resolveGoogleContinuation(profile.token, { action: 'COMPLETE_PLAYER_PROFILE', gender, baseCategoryId: category, ...declarations }, signal))} />
    </div>}
    {!validating && (!profile || reviewProfile) && <div className="mt-auto flex flex-col gap-2 pt-8">
      {primary && <Button type="button" disabled={busy} className="h-12" onClick={primary.action}>
        <ButtonLoadingContent loading={busy}>{primary.label}</ButtonLoadingContent>
      </Button>}
      {!primary && !continuation && error && retry && <Button type="button" className="h-12" onClick={retry}>Reintentar</Button>}
      <Button type="button" variant={continuation?.purpose === 'SELECT_ACTIVITY' ? 'ghost' : 'secondary'} className="h-12" onClick={onClose}>{profile ? 'Volver' : 'Volver al acceso'}</Button>
    </div>}
  </AuthScreen>
}

type Gender = 'MALE' | 'FEMALE' | 'OTHER'

export function AddPlayerActivity({ onClose, progress }: { onClose: () => void; progress?: { gender: Gender | null; baseCategoryId: string | null } | null }) {
  const journey = useGoogleJourney()
  const [confirmed, setConfirmed] = useState(false)
  if (!confirmed) return <ActivityPreview activity="PLAYER" onClose={onClose} onConfirm={() => setConfirmed(true)} />
  return <AuthScreen identity>
    <h1 className="text-2xl font-semibold">Creá tu perfil de jugador</h1>
    <p className="mt-4 text-[#605E64]">Completá tus datos deportivos para usar tu cuenta como jugador.</p>
    {journey.state.error && <p role="alert" className="mt-4 text-[#AA3030]">{journey.state.error}</p>}
    <GooglePlayerFields progress={{ gender: progress?.gender ?? undefined, baseCategoryId: progress?.baseCategoryId ?? undefined }} busy={journey.state.busy} submit={(gender, baseCategoryId, declarations) =>
      journey.run(signal => addAccountActivity({ activity: 'PLAYER', gender, baseCategoryId, ...declarations }, signal))} />
    <Button type="button" variant="secondary" className="mt-3 h-12" onClick={onClose}>Cancelar</Button>
  </AuthScreen>
}

function ActivityPreview({ activity, onClose, onConfirm, busy = false, error }: {
  activity: AccessActivity; onClose: () => void; onConfirm: () => void; busy?: boolean; error?: string
}) {
  const club = activity === 'CLUB'
  return <AuthScreen identity>
    <h1 className="text-2xl font-semibold leading-8">{club ? 'Registrá tu club con tu cuenta' : 'Sumá tu perfil de jugador'}</h1>
    <p className="mt-5 text-base leading-6 text-[#605E64]">{club ? 'Podés jugar torneos y administrar un club con el mismo email.' : 'Seguí administrando tu club y empezá a jugar torneos con la misma cuenta.'}</p>
    <div className="mt-5"><RegistrationBanner tone="info" icon={activityCheck} title={club ? 'Tu perfil de jugador se conserva' : 'Tu club sigue como está'} detail={club ? 'Vas a completar club, plan y sede/canchas. Podés administrar un club.' : 'Completá únicamente los datos deportivos que faltan. Tu historial y permisos se conservan.'} /></div>
    <p className="mt-5 text-base leading-6 text-[#605E64]">Disponible también si ingresaste con email y contraseña.</p>
    {error && <p role="alert" className="mt-4 text-[#AA3030]">{error}</p>}
    <div className="mt-auto flex flex-col gap-2 pt-8">
      <Button type="button" className="h-12" disabled={busy} onClick={onConfirm}><ButtonLoadingContent loading={busy}>{club ? 'Registrar mi club' : 'Completar perfil de jugador'}</ButtonLoadingContent></Button>
      <Button type="button" variant="secondary" className="h-12" disabled={busy} onClick={onClose}>{club ? 'Volver como jugador' : 'Volver a mi club'}</Button>
    </div>
  </AuthScreen>
}

export function useAddClubActivity() {
  const journey = useGoogleJourney()
  const [open, setOpen] = useState(false)
  const [existing, setExisting] = useState<AuthPrincipal>()
  const existingGeneration = useRef<number>()
  const { entryPath, retryValidation } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const legacyAccount = location.pathname === '/auth/continue' && new URLSearchParams(location.search).get('account') === '1'
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (open && dialog.current && !dialog.current.open) dialog.current.showModal() }, [open])
  const close = () => { journey.close(); setExisting(undefined); setOpen(false) }
  const addClub = (signal: AbortSignal) => {
    const generation = currentSessionGeneration()
    return addAccountActivity({ activity: 'CLUB' }, signal).catch(async error => {
    if (error instanceof ApiError && error.code === 'AUTH_ACTIVITY_CONFLICT') {
      const principal = await fetchCurrentUser()
      if (!signal.aborted && generation === currentSessionGeneration() && accessChoices(principal.accessContexts).filter(choice => choice.activity === 'CLUB').length === 1) {
        existingGeneration.current = generation
        setExisting(principal)
        setOpen(true)
      }
    }
    throw error
    })
  }
  const openClub = () => {
    if (!existing || existingGeneration.current !== currentSessionGeneration()) { close(); return }
    const club = (existing.accessContexts ?? []).filter(context => context.activity === 'CLUB')
    const path = entryPath({ ...existing, accessContexts: club })
    retryValidation()
    close()
    navigate(path, { replace: true })
  }
  const preview = open ? createPortal(<dialog ref={dialog} className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-auto bg-[#120F18]" aria-label="Registrar mi club" onCancel={event => { event.preventDefault(); if (!journey.state.busy) close() }}>
    {existing ? <AuthScreen identity><h1 className="text-2xl font-semibold leading-8">Ya administrás un club</h1><div className="mt-5"><RegistrationBanner tone="info" icon={activityCheck} title="Un club por cuenta" detail="Ingresá a la administración de tu club existente para continuar." /></div><p className="mt-5 text-base leading-6 text-[#605E64]">Tu perfil de jugador sigue disponible. No creamos otro club.</p><div className="mt-auto flex flex-col gap-2 pt-8"><Button className="h-12" onClick={openClub}>Administrar mi club</Button><Button variant="secondary" className="h-12" onClick={close}>Como jugador</Button></div></AuthScreen> : journey.state.response ? <GoogleJourneyScreen journey={journey} onClose={close} /> : <ActivityPreview activity="CLUB" busy={journey.state.busy} error={journey.state.error} onClose={close} onConfirm={() => journey.run(addClub)} />}
  </dialog>, document.body) : null
  return { ...journey.state, addClub: () => { if (legacyAccount) journey.run(addClub); else setOpen(true) }, preview }
}

function GooglePlayerFields({ progress, busy, submit, onBack }: {
  progress: Pick<GoogleContinuation['progress'], 'gender' | 'baseCategoryId'>; busy: boolean
  submit: (gender: Gender, category: string, declarations: { ageDeclaration: Exclude<AgeDeclaration, ''>; publicationRequested: boolean; termsVersion: string }) => void
  onBack?: () => void
}) {
  const [ageDeclaration, setAgeDeclaration] = useState<AgeDeclaration>('')
  const [publicationRequested, setPublicationRequested] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [gender, setGender] = useState<'' | Gender>(progress.gender ?? '')
  const [category, setCategory] = useState(progress.baseCategoryId ?? '')
  const [categories, setCategories] = useState<Category[]>([])
  const [catalogError, setCatalogError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (progress.baseCategoryId) return
    const controller = new AbortController()
    void unauthenticated.get<unknown>('/categories', { signal: controller.signal }).then(value => {
      const catalog = parseCatalog(value)
      if (!catalog?.length) throw new Error('Unavailable category catalog')
      if (!controller.signal.aborted) setCategories(catalog)
    }).catch(() => { if (!controller.signal.aborted) setCatalogError(true) })
    return () => controller.abort()
  }, [progress.baseCategoryId, attempt])

  return <form className="mt-6 flex flex-1 flex-col gap-4" onSubmit={event => {
    event.preventDefault()
    if (gender && category && ageDeclaration && termsAccepted) submit(gender, category, { ageDeclaration, publicationRequested, termsVersion: PLAYER_TERMS_VERSION })
  }}>
    {!progress.gender && <label className="grid gap-2 text-sm font-medium">
      <span>Sexo <span aria-hidden="true" className="text-[#EF4444]">*</span></span>
      <NativeSelect className="h-14 rounded-lg border border-[#929195] bg-white p-4" required value={gender}
        onChange={event => setGender(event.target.value === 'MALE' || event.target.value === 'FEMALE' ? event.target.value : '')}>
        <option value="">Seleccioná tu sexo</option><option value="MALE">Caballeros</option><option value="FEMALE">Damas</option>
      </NativeSelect>
    </label>}
    {!progress.baseCategoryId && <label className="grid gap-2 text-sm font-medium">
      <span>Categoría <span aria-hidden="true" className="text-[#EF4444]">*</span></span>
      <NativeSelect className="h-14 rounded-lg border border-[#929195] bg-white p-4" required value={category}
        onChange={event => setCategory(event.target.value)} disabled={!categories.length}>
        <option value="">{categories.length ? 'Seleccioná tu categoría' : 'Cargando categorías…'}</option>
        {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </NativeSelect>
    </label>}
    {catalogError && <button type="button" className="min-h-11 self-start underline" onClick={() => {
      setCatalogError(false)
      setAttempt(value => value + 1)
    }}>Reintentar la carga de categorías</button>}
    <div className="mt-auto flex flex-col gap-2">
      <PlayerPrivacyFields age={ageDeclaration} setAge={value => { setAgeDeclaration(value); setTermsAccepted(false) }} setRequested={setPublicationRequested} disabled={busy} />
      <TermsCheckbox adultNotice={ageDeclaration === 'ADULT'} checked={termsAccepted} onChange={setTermsAccepted} disabled={busy} />
      <PlayerPublicationChoice age={ageDeclaration} requested={publicationRequested} setRequested={setPublicationRequested} disabled={busy} />
      <Button type="submit" className="h-12" disabled={busy || !gender || !category || !ageDeclaration || !termsAccepted}>
        <ButtonLoadingContent loading={busy}>Continuar</ButtonLoadingContent>
      </Button>
      {onBack && <Button type="button" variant="secondary" disabled={busy} className="h-12" onClick={onBack}>Volver</Button>}
    </div>
  </form>
}
