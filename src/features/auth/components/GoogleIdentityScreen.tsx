import { useEffect, useRef } from 'react'
import { AuthScreen } from './AuthScreen'
import { RegistrationBanner, type BannerTone } from './RegistrationShell'
import { Button } from '@/components/ui/button'
import spinner from '@/assets/ui/button-spinner.svg?url'
import check from '@/assets/club-events/banner-check.svg?url'
import clock from '@/assets/auth/google-identity-clock.svg?url'

type Status = 'link' | 'linking' | 'linked' | 'linkerror' | 'external' | 'verifyWait' | 'verifySending' | 'verifyError' | 'verifyTransient' | 'verifyProgress' | 'verifySuccess' | 'verifyInvalid' | 'verifyExpired' | 'verifyUsed' | 'different'

type Copy = { title: string; intro?: string; banner: string; detail: string; tone: BannerTone; note?: string; action?: string; loading?: boolean }
function copy(status: Status, email?: string | null): Copy {
  const address = email || 'tu correo'
  switch (status) {
    case 'link': return { title: 'Tu cuenta, como siempre', intro: 'Google confirmó tu email. Continuá para vincular este acceso a tu cuenta de PadelCheck.', banner: 'Mismo email acreditado', detail: address, tone: 'info', note: 'Conservás tu perfil, clubes e historial. También podés seguir usando tu contraseña.', action: 'Vincular y continuar' }
    case 'linking': return { title: 'Estamos vinculando tu acceso…', intro: 'Conservamos tu cuenta y tu historial.', banner: 'Vinculación en curso', detail: 'Esperá a que terminemos. No hace falta volver a enviar la solicitud.', tone: 'info', loading: true }
    case 'linked': return { title: 'Ya podés entrar con Google', intro: 'Continuá al destino que tenías pendiente.', banner: 'Tu cuenta está vinculada', detail: 'Tu perfil, clubes e historial siguen en la misma cuenta.', tone: 'success', action: 'Continuar' }
    case 'linkerror': return { title: 'No pudimos vincular tu acceso', banner: 'Intentá de nuevo', detail: 'Conservamos tu intención de acceso. No se creó otra cuenta.', tone: 'error', action: 'Reintentar' }
    case 'external': return { title: 'Confirmá tu email', intro: 'Para continuar con esta cuenta de Google, necesitamos verificar tu correo.', banner: 'Un paso para cuidar tu cuenta', detail: `Enviaremos un enlace de un solo uso a ${address}.`, tone: 'info', note: 'La cuenta se vincula o activa después de verificar el enlace.', action: 'Enviar enlace' }
    case 'verifyWait': return { title: 'Revisá tu correo', banner: 'Te enviamos un enlace', detail: `Abrí el email enviado a ${address} para verificar que es tuyo.`, tone: 'info', note: 'Revisá también spam. Reenviar el enlace no verifica tu email.', action: 'Reenviar enlace' }
    case 'verifySending': return { title: 'Estamos enviando el enlace…', banner: 'Envío en curso', detail: 'Esperá un momento. No hace falta repetir la solicitud.', tone: 'info', loading: true }
    case 'verifyError': return { title: 'No pudimos enviar el enlace', banner: 'El envío no se completó', detail: 'Intentá nuevamente para verificar tu email y continuar.', tone: 'error', action: 'Reintentar envío' }
    case 'verifyTransient': return { title: 'No pudimos verificar el enlace', banner: 'Intentá de nuevo', detail: 'Revisá tu conexión y volvé a intentar.', tone: 'error', action: 'Reintentar' }
    case 'verifyProgress': return { title: 'Estamos verificando tu email…', banner: 'Verificación en curso', detail: 'Todavía no habilitamos el acceso a tu cuenta.', tone: 'info', loading: true }
    case 'verifySuccess': return { title: 'Email confirmado', banner: 'Ya comprobamos que es tuyo', detail: 'Ahora podemos completar la vinculación o activación de tu cuenta.', tone: 'success', action: 'Continuar' }
    case 'verifyInvalid': return { title: 'Este enlace no es válido', banner: 'Pedí otro enlace', detail: 'Para verificar tu email, usá un enlace nuevo enviado a tu correo.', tone: 'warning', note: 'Volvé al acceso e ingresá nuevamente con Google para solicitar otro enlace.', action: 'Enviar un nuevo enlace' }
    case 'verifyExpired': return { title: 'El enlace venció', banner: 'Tu email sigue pendiente', detail: 'Pedí otro enlace para verificar tu correo y continuar.', tone: 'warning', note: 'Volvé al acceso e ingresá nuevamente con Google para solicitar otro enlace.', action: 'Enviar un nuevo enlace' }
    case 'verifyUsed': return { title: 'Este enlace ya se usó', banner: 'Volvé al acceso', detail: 'Revisaremos el estado actual de tu cuenta al ingresar. Si falta verificar, podrás pedir otro enlace.', tone: 'info' }
    case 'different': return { title: 'Usá el email de tu cuenta', banner: 'Los emails no coinciden', detail: 'Volvé al acceso y elegí la cuenta de Google que corresponde al email de PadelCheck.', tone: 'warning', note: 'No vinculamos ni unimos cuentas con emails distintos.' }
  }
}
export function GoogleIdentityScreen({ status, email, onPrimary, onClose }: { status: Status; email?: string | null; onPrimary: () => void; onClose: () => void }) {
  const c = copy(status, email)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [status])
  return <AuthScreen identity>
    <h1 ref={heading} tabIndex={-1} className={`text-2xl font-semibold leading-8 outline-none ${status === 'linking' ? 'max-w-[300px]' : ''}`}>{c.title}</h1>
    {c.intro && <p className="mt-5 text-base leading-6 text-[#605E64]">{c.intro}</p>}
    <div className="mt-5"><RegistrationBanner title={c.banner} detail={c.detail} tone={c.tone} icon={status === 'link' || status === 'verifyUsed' ? check : c.loading || ['external', 'verifyWait', 'verifyInvalid', 'verifyExpired', 'different'].includes(status) ? clock : undefined} /></div>
    {c.note && <p className="mt-5 text-base leading-6 text-[#605E64]">{c.note}</p>}
    {c.loading ? <div className="flex flex-1 items-center justify-center"><img src={spinner} alt="" width={40} height={40} className="animate-spin [animation-duration:800ms] motion-reduce:animate-none" /></div>
      : <div className="mt-auto flex flex-col gap-2 pt-8">{c.action && <Button type="button" className="h-12" onClick={onPrimary}>{c.action}</Button>}
        {status !== 'linked' && status !== 'verifySuccess' && <Button type="button" variant={status === 'verifyUsed' || status === 'different' ? 'primary' : 'secondary'} className="h-12" onClick={onClose}>Volver al acceso</Button>}</div>}
  </AuthScreen>
}
