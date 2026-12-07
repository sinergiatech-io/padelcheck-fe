import { Link } from 'react-router-dom'
import { PrivacyPolicy, TermsOfService } from './LegalDocuments'
import { PublicFooter } from '@/features/public/shared/components/PublicFooter'

export function PilotLegalPage({ document }: { document: 'terms' | 'privacy' }) {
  return (
    <div className="min-h-screen bg-white text-dark-900">
      <main className="mx-auto grid max-w-2xl gap-4 px-4 py-10">
        <Link to="/" className="underline">Volver al inicio</Link>
        {document === 'terms' ? <TermsOfService /> : <PrivacyPolicy />}
      </main>
      <PublicFooter />
    </div>
  )
}
