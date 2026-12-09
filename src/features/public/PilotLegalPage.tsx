import { Link } from 'react-router-dom'
import { PrivacyPolicy, TermsOfService } from './LegalDocuments'
import { PrivacyPolicy as PrivacyPolicyV1, TermsOfService as TermsOfServiceV1 } from './LegalDocumentsV1'
import { PrivacyPolicy as PrivacyPolicyV2, TermsOfService as TermsOfServiceV2 } from './LegalDocumentsV2'
import { PublicFooter } from '@/features/public/shared/components/PublicFooter'

const legalDocuments = {
  terms: { 1: TermsOfServiceV1, 2: TermsOfServiceV2, 3: TermsOfService },
  privacy: { 1: PrivacyPolicyV1, 2: PrivacyPolicyV2, 3: PrivacyPolicy },
}

export function PilotLegalPage({ document, version = 3 }: { document: 'terms' | 'privacy'; version?: 1 | 2 | 3 }) {
  const Document = legalDocuments[document][version]
  const path = document === 'terms' ? '/condiciones-del-servicio' : '/privacidad'
  return (
    <div className="min-h-screen bg-white text-dark-900">
      <main className="mx-auto grid max-w-2xl gap-4 px-4 py-10">
        <Link to="/" className="underline">Volver al inicio</Link>
        <Document />
        {version === 3 && <nav className="flex flex-wrap gap-4" aria-label="Versiones anteriores">
          <Link className="underline" to={path + '/v2'}>Versión 2</Link>
          <Link className="underline" to={path + '/v1'}>Versión 1</Link>
        </nav>}
      </main>
      <PublicFooter />
    </div>
  )
}
