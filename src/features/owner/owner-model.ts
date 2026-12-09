// Pure helpers for the owner backoffice (KAN-270). Unit-tested by scripts/test-transfer.cjs.

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/

/** Splits the recipients textarea (newlines, commas, semicolons or spaces), trims and drops case-insensitive repeats. */
export function parseRecipients(text: string): { emails: string[]; invalid: string[] } {
  const seen = new Set<string>()
  const emails: string[] = []
  const invalid: string[] = []
  for (const raw of text.split(/[\s,;]+/)) {
    const value = raw.trim()
    if (!value) continue
    if (!EMAIL.test(value)) { invalid.push(value); continue }
    const key = value.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    emails.push(value)
  }
  return { emails, invalid }
}

export const MAX_RECIPIENTS = 20

export function noticeTitle(type: string): string {
  if (type === 'TRANSFER_REQUESTED') return 'Eligió pagar por transferencia'
  if (type === 'ONBOARDING_COMPLETED') return 'Completó el alta'
  return 'Aviso'
}

export function mediumText(medium: string | null | undefined): string | null {
  if (medium === 'TRANSFER') return 'Transferencia'
  if (medium === 'MERCADO_PAGO') return 'Mercado Pago'
  if (medium === 'COURTESY') return 'Cortesía'
  return null
}

/** One line for a club's open paid-plan request, e.g. «Pidió ELITE · Transferencia». */
export function pendingLine(request: { planCode: string; paymentMedium: string | null } | null | undefined): string | null {
  if (!request) return null
  const medium = mediumText(request.paymentMedium)
  return `Pidió ${request.planCode}${medium ? ` · ${medium}` : ''}`
}

/** Business-readable date and time in Buenos Aires for an ISO instant. */
export function instantText(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23', timeZone: 'America/Argentina/Buenos_Aires' }).format(date)
}
