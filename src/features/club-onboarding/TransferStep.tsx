import type { Ref } from 'react'
import { TransferDetails } from '@/features/billing-transfer/TransferDetails'
import { EMPTY_BANK_DETAILS } from '@/features/billing-transfer/transfer-model'
import { RegistrationBanner } from '@/features/auth/components/RegistrationShell'
import type { ClubOnboardingFlow, FlowState } from './flow'
import { PrimaryButton, StepFrame, StepHeading, TextButton } from './ui'

/** KAN-270: the club chose to pay PRO/ELITE by bank transfer. FREE stays active and the venue step is never blocked. */
export function TransferStep({ flow, state, titleRef }: { flow: ClubOnboardingFlow; state: FlowState; titleRef: Ref<HTMLHeadingElement> }) {
  const plan = state.transfer?.planCode ?? state.selectedPlan
  return <StepFrame divider footer={<>
    <PrimaryButton label="Configurar sede y canchas" onClick={() => flow.goVenue()} />
    <TextButton label="Elegir otro medio de pago" onClick={() => flow.backToPlan()} />
  </>}>
    <StepHeading step="Paso 4 de 5 · Pago" title="Pagá por transferencia" subtitle={`Registramos tu pedido del plan ${plan}.`} titleRef={titleRef} />
    <RegistrationBanner tone="warning" title="Esperando la transferencia" detail={`FREE sigue activo. Activamos ${plan} cuando confirmemos el pago. Podés seguir configurando tu club.`} />
    <TransferDetails details={state.transfer?.bankDetails ?? EMPTY_BANK_DETAILS} planName={plan} />
  </StepFrame>
}
