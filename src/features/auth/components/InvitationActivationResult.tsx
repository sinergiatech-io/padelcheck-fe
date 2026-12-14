import { Button } from '@/components/ui/button'
import { AuthScreen } from './AuthScreen'
import { RegistrationBanner } from './RegistrationShell'

/** Results shown only after the server has authenticated the Google identity. */
export function InvitationActivationResult({ onContinue }: { onContinue: () => void }) {
  return <AuthScreen identity>
    <h1 tabIndex={-1} className="text-2xl font-semibold leading-8">Tu cuenta está activa</h1>
    <div className="mt-5"><RegistrationBanner tone="success" title="Tu perfil sigue con vos"
      detail="Conservás tu categoría, clubes e historial. Ya podés entrar con Google." /></div>
    <Button type="button" className="mt-auto h-12" onClick={onContinue}>Continuar</Button>
  </AuthScreen>
}

export function InvitationAccountUnavailable({ onClose }: { onClose: () => void }) {
  return <AuthScreen identity>
    <h1 tabIndex={-1} className="text-2xl font-semibold leading-8">No podés acceder a esta cuenta</h1>
    <div className="mt-5"><RegistrationBanner tone="neutral" title="Acceso no habilitado"
      detail="Ingresar con Google o verificar el email no cambia el bloqueo o la baja de tu cuenta." /></div>
    <Button type="button" className="mt-auto h-12" onClick={onClose}>Volver al acceso</Button>
  </AuthScreen>
}
