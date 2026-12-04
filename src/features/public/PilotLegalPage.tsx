import { Link } from 'react-router-dom'
import { PublicFooter } from '@/features/public/shared/components/PublicFooter'

export function PilotLegalPage({ document }: { document: 'terms' | 'privacy' }) {
  const terms = document === 'terms'
  return <div className="min-h-screen bg-white text-dark-900">
    <main className="mx-auto grid max-w-2xl gap-4 px-4 py-10">
      <Link to="/" className="underline">Volver al inicio</Link>
      <h1 className="text-2xl font-bold">{terms ? 'Condiciones del Servicio' : 'Política de Privacidad'}</h1>
      <p role="status" className="rounded-md bg-[#FAFAEB] p-3">Versión de prueba. Usala con datos ficticios durante la aceptación del piloto.</p>
      {terms ? <>
        <p>PadelCheck permite registrar clubes y jugadores, organizar torneos y consultar resultados deportivos. Para esta prueba, usá cuentas y datos ficticios y respetá los permisos asignados a tu cuenta.</p>
        <p>La autorización de publicación se solicita por separado para los jugadores menores de edad.</p>
        <Link className="underline" to="/privacidad">Política de Privacidad</Link>
      </> : <>
        <p>El entorno de prueba registra los datos de las cuentas, la declaración de edad, las aceptaciones y los datos deportivos ingresados con fines de verificación.</p>
        <p>Quien consulta un torneo o ranking público puede ver el nombre de un jugador adulto o el de un menor con autorización vigente. Para otros jugadores se usa un alias deportivo aprobado o el rótulo «Nombre reservado».</p>
        <p>Podés retirar la autorización desde el enlace con el que la confirmaste.</p>
      </>}
    </main>
    <PublicFooter />
  </div>
}
