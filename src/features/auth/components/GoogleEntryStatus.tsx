import { AuthScreen } from './AuthScreen'
import { RegistrationBanner } from './RegistrationShell'

export type EntryStatus = 'opening' | 'network' | 'popup' | 'expired'
export function GoogleEntryStatus({ status, onClose, onHelp }: { status: EntryStatus; onClose: () => void; onHelp?: () => void }) {
  const opening = status === 'opening'
  const expired = status === 'expired'
  const popup = status === 'popup'
  return <AuthScreen identity>
    <h1 tabIndex={-1} autoFocus className={`text-2xl font-semibold leading-8 outline-none ${status === 'network' ? 'max-w-[330px]' : ''}`}>{opening ? 'Estamos abriendo Google…' : expired ? 'Volvé a iniciar el acceso' : popup ? 'Permití la ventana de Google' : 'No pudimos completar el acceso'}</h1>
    <div className="mt-5 [&_img]:grayscale [&_img]:opacity-70"><RegistrationBanner clock={opening || popup || expired} clockColor="#605E64" tone={opening ? 'info' : expired || popup ? 'warning' : 'error'} title={opening ? 'Continuá en Google' : expired ? 'El acceso venció' : popup ? 'Tu navegador podría bloquear la ventana' : 'Intentá de nuevo'} detail={opening ? 'Elegí tu cuenta. Al volver retomaremos este acceso.' : expired ? 'Ingresá nuevamente para continuar de forma segura. Conservamos únicamente los datos ya guardados.' : popup ? 'Permití las ventanas emergentes para continuar. Después, volvé a intentarlo.' : 'No pudimos completar el acceso con Google. Revisá tu conexión e intentá otra vez.'} /></div>
    <p className={`mt-5 text-base leading-6 text-[#605E64] ${status === 'network' ? 'max-w-[330px]' : ''}`}>{opening ? 'Tu intención y el destino pendiente se conservan.' : expired || popup ? '' : 'Conservamos la actividad y el destino que elegiste.'}</p>
    <div className="mt-auto flex flex-col gap-2 pt-8"><button type="button" onClick={onClose} className="h-12 rounded-lg bg-[#C9CF38] text-sm font-medium">{opening ? 'Cancelar' : expired ? 'Iniciar sesión' : 'Reintentar'}</button>{opening && onHelp && <button type="button" onClick={onHelp} className="h-12 rounded-lg text-sm font-medium">No se abrió Google</button>}{!opening && !expired && <button type="button" onClick={onClose} className="h-12 rounded-lg border border-[#929195] text-sm font-medium">Volver al acceso</button>}</div>
  </AuthScreen>
}
