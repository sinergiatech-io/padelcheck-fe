import { Navigate, useSearchParams } from 'react-router-dom'
import { readGoogleClubDraft } from '@/features/club-onboarding/google-club-draft'
import { loadSession } from '@/features/club-onboarding/model'

export function CheckoutReturnPage() {
  const [params] = useSearchParams()
  const source = params.get('source')
  const onboarding = source === 'onboarding' || (source === null && hasOnboardingCheckout())
  return <Navigate to={onboarding ? '/register/club' : '/club/plan'} replace />
}

function hasOnboardingCheckout() {
  if (readGoogleClubDraft()) return true
  try {
    return loadSession(window.localStorage)?.paying === true
  } catch {
    return false
  }
}
