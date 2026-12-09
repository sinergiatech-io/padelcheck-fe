import { Link } from 'react-router-dom'
import { PrivacyPolicy, TermsOfService } from './LegalDocuments'
import { PrivacyPolicy as PrivacyPolicyV1, TermsOfService as TermsOfServiceV1 } from './LegalDocumentsV1'
import { PublicFooter } from '@/features/public/shared/components/PublicFooter'

export function PilotLegalPage({ document, previous = false }: { document: 'terms' | 'privacy'; previous?: boolean }) {
  return (
    <div className="min-h-screen bg-white text-dark-900">
      <main className="mx-auto grid max-w-2xl gap-4 px-4 py-10">
        <Link to="/" className="underline">Volver al inicio</Link>
        {document === 'terms' ? (previous ? <TermsOfServiceV1 /> : <TermsOfService />) : (previous ? <PrivacyPolicyV1 /> : <PrivacyPolicy />)}
        {!previous && <Link className="underline" to={document === 'terms' ? '/condiciones-del-servicio/v1' : '/privacidad/v1'}>Consultar versión anterior</Link>}
      </main>
      <PublicFooter />
    </div>
  )
}
