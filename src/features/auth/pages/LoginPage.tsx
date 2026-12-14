import { isTournamentEnrollment, rememberEnrollment } from '../tournament-enrollment'
import { useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import clubIcon from '@/assets/auth/club.svg?url'
import eyeOffIcon from '@/assets/auth/eye.svg?url'
import eyeOnIcon from '@/assets/auth/eye-on.svg?url'
import personIcon from '@/assets/auth/person.svg?url'
import { login as loginRequest } from '@/features/auth/api/login'
import { AUTH_COPY, loginErrorMessage, type LoginNotice } from '@/features/auth/auth-copy'
import { AuthScreen } from '@/features/auth/components/AuthScreen'
import './auth-inputs.css'
import { GoogleEntry } from '@/features/auth/components/GoogleJourney'
import { LoginBanner } from '@/features/auth/components/LoginBanner'
import { useAuth } from '@/context/AuthContext'
import { ROUTES } from '@/lib/constants'
import { consumeLoginNotice } from '@/features/auth/login-notice'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ButtonLoadingContent } from '@/components/ui/button-loading-content'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
})

type LoginFormValues = z.infer<typeof loginSchema>

const fieldClass =
  'auth-touch-field h-14 rounded-md border-[#929195] bg-[#FEFEFE] px-4 text-sm font-medium leading-5 text-[#120F18] placeholder:text-[#605E64] shadow-none focus-visible:ring-0'
const fieldErrorClass = 'border-[#EF4444]'
const messageClass = 'text-right text-sm font-medium leading-5 text-[#AA3030]'

export function LoginPage() {
  const { login, entryPath } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const returnUrl = searchParams.get('returnUrl')
  const enrolling = isTournamentEnrollment(returnUrl)
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<LoginNotice | null>(() =>
    consumeLoginNotice() === 'expired' || searchParams.get('notice') === 'expired'
      ? { tone: 'warning', title: AUTH_COPY.expired }
      : null,
  )
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const releaseBlocked = () => {
    setFormError((current) => (current?.code === 'AUTH_ACCOUNT_BLOCKED' ? null : current))
  }

  const onSubmit = async (values: LoginFormValues) => {
    if (submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    setFormError(null)
    try {
      const data = await loginRequest(values)
      const accepted = login(data.accessToken, data.context, data.expiresIn)
      if (!accepted) return
      if (data.context.platformRole === 'SUPER_ADMIN') {
        navigate('/owner', { replace: true })
        return
      }
      navigate(entryPath(data.context, returnUrl), { replace: true })
    } catch (error) {
      setFormError(loginErrorMessage(error))
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  const paleSubmit = submitting || formError?.code === 'AUTH_ACCOUNT_BLOCKED'

  return (
    <AuthScreen>
      {location.state?.fromInvitation && <button type="button" className="mb-4 min-h-11 self-start text-sm underline" onClick={() => navigate(-1)}>Volver a la invitación</button>}
      <h1 className="text-2xl font-semibold leading-8 text-[#120F18]">Iniciar sesión</h1>
      {formError ? (
        <div className="mt-4">
          <LoginBanner {...formError} />
        </div>
      ) : null}
      {enrolling && <div className="mt-4 rounded-lg border border-[#bfdaff] bg-[#ebf3fe] p-3" role="status">
        <strong className="text-sm">Ingresá para inscribirte</strong>
        <p className="text-xs text-[#605e64]">Después de ingresar o crear tu cuenta de jugador, seguís en {searchParams.get('tournament')?.slice(0, 160) || 'este torneo'}.</p>
      </div>}
      <Form {...form}>
        <form className="mt-4 flex flex-col gap-4" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FormField
            control={form.control}
            name="email"
            render={({ field, fieldState }) => (
              <FormItem className="flex flex-col gap-2 space-y-0">
                <FormLabel className="text-sm font-medium leading-5 text-[#120F18]">Email</FormLabel>
                <div className="w-full">
                  <FormControl>
                    <Input
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="nombre@correo.com"
                      className={`${fieldClass} ${fieldState.error ? fieldErrorClass : ''}`}
                      {...field}
                      onChange={(event) => {
                        releaseBlocked()
                        field.onChange(event)
                      }}
                    />
                  </FormControl>
                  <FormMessage className={messageClass} />
                </div>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field, fieldState }) => (
              <FormItem className="flex flex-col gap-2 space-y-0">
                <FormLabel className="text-sm font-medium leading-5 text-[#120F18]">Contraseña</FormLabel>
                <div className="w-full">
                  <div className="relative w-full">
                    <FormControl>
                      <Input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Ingresá tu contraseña"
                      className={`${fieldClass} pr-12 ${fieldState.error ? fieldErrorClass : ''}`}
                      {...field}
                      onChange={(event) => {
                        releaseBlocked()
                        field.onChange(event)
                      }}
                      />
                    </FormControl>
                    <button
                      type="button"
                      className="absolute right-4 top-1/2 -translate-y-1/2"
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      onClick={() => setShowPassword((value) => !value)}
                    >
                      <img src={showPassword ? eyeOnIcon : eyeOffIcon} alt="" className="h-6 w-6" />
                    </button>
                  </div>
                  <FormMessage className={messageClass} />
                </div>
              </FormItem>
            )}
          />
          <button
            type="button"
            onClick={() => { rememberEnrollment('recovery', returnUrl); navigate('/forgot-password') }}
            className="flex h-11 w-full items-center justify-center text-sm font-medium leading-5 text-[#120F18] disabled:opacity-100"
          >
            ¿Olvidaste tu contraseña?
          </button>
          <button
            type="submit"
            className={`flex h-12 w-full items-center justify-center rounded-md text-sm font-medium leading-normal ${
              paleSubmit ? 'bg-[#EEF0C1] text-[#605E64]' : 'bg-[#C9CF38] text-[#120F18]'
            }`}
            disabled={paleSubmit}
            aria-busy={submitting}
            aria-label={submitting ? 'Ingresando…' : undefined}
          >
            <ButtonLoadingContent loading={submitting}>
              {submitting ? 'Ingresando…' : 'Iniciar sesión'}
            </ButtonLoadingContent>
          </button>
        </form>
      </Form>
      <div className="mt-4 flex h-6 items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-[#B6B5B7]" />
        <span className="text-base font-normal leading-6 text-[#605E64]">o</span>
        <span className="h-px flex-1 bg-[#B6B5B7]" />
      </div>
      <div className="mt-4"><GoogleEntry fromInvitation={!!location.state?.fromInvitation} intent={enrolling ? 'PLAYER' : undefined} returnPath={returnUrl} disabled={submitting} /></div>
      <p className="mt-4 text-base leading-6 text-[#605E64]">¿No tenés cuenta? Registrate como</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => navigate(`/register/player${searchParams.get('returnUrl') ? `?returnUrl=${encodeURIComponent(searchParams.get('returnUrl')!)}` : ''}`)}
          className="flex h-12 items-center justify-center gap-2 rounded-md border border-[#929195] pl-2 pr-4 text-sm font-medium leading-normal text-[#120F18] disabled:opacity-100"
        >
          <img src={personIcon} alt="" width={20} height={20} className="h-5 w-5" />
          Jugador
        </button>
        <button
          type="button"
          onClick={() => navigate(ROUTES.registerClub + (searchParams.get('returnUrl') ? `?returnUrl=${encodeURIComponent(searchParams.get('returnUrl')!)}` : ''))}
          className="flex h-12 items-center justify-center gap-2 rounded-md border border-[#929195] pl-2 pr-4 text-sm font-medium leading-normal text-[#120F18] disabled:opacity-100"
        >
          <img src={clubIcon} alt="" width={20} height={20.5} className="h-[20.5px] w-5" />
          Club
        </button>
      </div>
      <Button type="button" variant="ghost" className="mt-2 w-full" onClick={() => navigate('/help')}>Ayuda y soporte</Button>
      {!enrolling && <Button type="button" variant="ghost" className="mt-4 h-12 w-full md:hidden" onClick={() => navigate('/tournaments')}>Continuar como invitado</Button>}
    </AuthScreen>
  )
}
