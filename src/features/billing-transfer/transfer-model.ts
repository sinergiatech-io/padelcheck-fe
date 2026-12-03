// Bank transfer payment model (KAN-270). Pure TypeScript: unit-tested by scripts/test-transfer.cjs.

export type ChoosableMedium = 'MERCADO_PAGO' | 'TRANSFER'
export type TransferPlan = 'PRO' | 'ELITE'

export interface BankDetails {
  accountHolder: string | null
  cbuCvu: string | null
  alias: string | null
  bankName: string | null
  cuit: string | null
  instructions: string | null
}
export interface TransferRequest { planCode: TransferPlan; status: string; bankDetails: BankDetails }

export const MEDIUM_OPTIONS: { value: ChoosableMedium; label: string; detail: string }[] = [
  { value: 'MERCADO_PAGO', label: 'Mercado Pago', detail: 'Pagás online y el plan se activa cuando se acredita.' },
  { value: 'TRANSFER', label: 'Transferencia bancaria', detail: 'Te mostramos los datos para transferir. El plan se activa cuando confirmemos el pago.' },
]

/** Action button of the «¿Cómo querés pagar …?» modal. `mercadoPago` is the context label (checkout or quote). */
export function mediumActionLabel(medium: ChoosableMedium | null, mercadoPago: string): string {
  if (medium === 'TRANSFER') return 'Ver datos para transferir'
  if (medium === 'MERCADO_PAGO') return mercadoPago
  return 'Continuar'
}

export function mediumLabel(medium: unknown): string | null {
  if (medium === 'TRANSFER') return 'Transferencia'
  if (medium === 'MERCADO_PAGO') return 'Mercado Pago'
  if (medium === 'COURTESY') return 'Cortesía'
  return null
}

const nullable = (value: unknown) => typeof value === 'string' && value.trim() ? value.trim() : null
export const EMPTY_BANK_DETAILS: BankDetails = { accountHolder: null, cbuCvu: null, alias: null, bankName: null, cuit: null, instructions: null }

export function parseBankDetails(value: unknown): BankDetails {
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  return {
    accountHolder: nullable(raw.accountHolder), cbuCvu: nullable(raw.cbuCvu), alias: nullable(raw.alias),
    bankName: nullable(raw.bankName), cuit: nullable(raw.cuit), instructions: nullable(raw.instructions),
  }
}

export function parseTransferRequest(value: unknown): TransferRequest | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  if (raw.planCode !== 'PRO' && raw.planCode !== 'ELITE') return null
  if (raw.paymentMedium !== undefined && raw.paymentMedium !== 'TRANSFER') return null
  return { planCode: raw.planCode, status: typeof raw.status === 'string' ? raw.status : 'PENDING_PAYMENT', bankDetails: parseBankDetails(raw.bankDetails) }
}

export interface BankRow { key: keyof BankDetails; label: string; value: string; copy: boolean }
const ROWS: { key: Exclude<keyof BankDetails, 'instructions'>; label: string; copy: boolean }[] = [
  { key: 'accountHolder', label: 'Titular', copy: false },
  { key: 'cbuCvu', label: 'CBU/CVU', copy: true },
  { key: 'alias', label: 'Alias', copy: true },
  { key: 'bankName', label: 'Banco', copy: false },
  { key: 'cuit', label: 'CUIT', copy: true },
]
/** Only fields the owner saved: an empty field is hidden, never invented. */
export function bankRows(details: BankDetails): BankRow[] {
  return ROWS.flatMap(row => details[row.key] ? [{ ...row, value: details[row.key] as string }] : [])
}
/** A transfer needs at least a CBU/CVU or an alias to be payable. */
export function canTransfer(details: BankDetails) { return !!(details.cbuCvu || details.alias) }
