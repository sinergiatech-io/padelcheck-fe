import { FormEvent, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ownerApi, ownerError, type BankDetailsView, type NotificationRecipients } from './api'
import { instantText, MAX_RECIPIENTS, parseRecipients } from './owner-model'
import { OwnerNotice, OwnerShell } from './OwnerShell'

type BankForm = Omit<BankDetailsView, 'updatedAt'>
const EMPTY: BankForm = { accountHolder: '', cbuCvu: '', alias: '', bankName: '', cuit: '', instructions: '' }
const FIELDS: { key: Exclude<keyof BankForm, 'instructions'>; label: string; hint?: string; inputMode?: 'numeric' }[] = [
  { key: 'accountHolder', label: 'Titular' },
  { key: 'cbuCvu', label: 'CBU/CVU', hint: '22 dígitos', inputMode: 'numeric' },
  { key: 'alias', label: 'Alias', hint: '6 a 20 letras, números, puntos o guiones' },
  { key: 'bankName', label: 'Banco' },
  { key: 'cuit', label: 'CUIT', hint: '11 dígitos', inputMode: 'numeric' },
]
const blank = (value: string | null) => value && value.trim() ? value.trim() : null

/** KAN-270: bank details shown to clubs that pay by transfer, and who receives the owner notices. */
export function OwnerPaymentSettingsPage() {
  const [bank, setBank] = useState<BankForm>(EMPTY)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [recipients, setRecipients] = useState<NotificationRecipients | null>(null)
  const [recipientText, setRecipientText] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<'bank' | 'recipients' | null>(null)
  const [bankMessage, setBankMessage] = useState<{ text: string; error: boolean } | null>(null)
  const [recipientMessage, setRecipientMessage] = useState<{ text: string; error: boolean } | null>(null)

  function applyBank(view: BankDetailsView) {
    setBank({
      accountHolder: view.accountHolder ?? '', cbuCvu: view.cbuCvu ?? '', alias: view.alias ?? '',
      bankName: view.bankName ?? '', cuit: view.cuit ?? '', instructions: view.instructions ?? '',
    })
    setUpdatedAt(view.updatedAt)
  }
  function applyRecipients(view: NotificationRecipients) {
    setRecipients(view)
    setRecipientText(view.saved.join('\n'))
  }

  useEffect(() => {
    let active = true
    void Promise.allSettled([ownerApi.bankDetails(), ownerApi.recipients()]).then(([bankResult, recipientResult]) => {
      if (!active) return
      if (bankResult.status === 'fulfilled') applyBank(bankResult.value)
      else setBankMessage({ text: ownerError(bankResult.reason), error: true })
      if (recipientResult.status === 'fulfilled') applyRecipients(recipientResult.value)
      else setRecipientMessage({ text: ownerError(recipientResult.reason), error: true })
      setLoading(false)
    })
    return () => { active = false }
  }, [])

  async function saveBank(event: FormEvent) {
    event.preventDefault()
    setBusy('bank')
    setBankMessage(null)
    try {
      applyBank(await ownerApi.saveBankDetails({
        accountHolder: blank(bank.accountHolder), cbuCvu: blank(bank.cbuCvu), alias: blank(bank.alias),
        bankName: blank(bank.bankName), cuit: blank(bank.cuit), instructions: blank(bank.instructions),
      }))
      setBankMessage({ text: 'Los datos bancarios quedaron guardados.', error: false })
    } catch (caught) {
      setBankMessage({ text: ownerError(caught), error: true })
    } finally {
      setBusy(null)
    }
  }

  async function saveRecipients(event: FormEvent) {
    event.preventDefault()
    const parsed = parseRecipients(recipientText)
    if (parsed.invalid.length) {
      setRecipientMessage({ text: `Revisá estos emails: ${parsed.invalid.join(', ')}`, error: true })
      return
    }
    if (parsed.emails.length > MAX_RECIPIENTS) {
      setRecipientMessage({ text: `Podés cargar hasta ${MAX_RECIPIENTS} destinatarios.`, error: true })
      return
    }
    setBusy('recipients')
    setRecipientMessage(null)
    try {
      applyRecipients(await ownerApi.saveRecipients(parsed.emails))
      setRecipientMessage({ text: 'Los destinatarios quedaron guardados.', error: false })
    } catch (caught) {
      setRecipientMessage({ text: ownerError(caught), error: true })
    } finally {
      setBusy(null)
    }
  }

  return (
    <OwnerShell title="Cobro por transferencia">
      {loading && <p className="mb-4 text-sm text-dark-700">Cargando…</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Datos bancarios</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={(event) => void saveBank(event)} noValidate>
              <p className="text-sm text-dark-700">Los ven los clubes que eligen pagar PRO o ELITE por transferencia. Un campo vacío no se muestra.</p>
              {FIELDS.map((field) => (
                <div key={field.key} className="space-y-1">
                  <Label htmlFor={`bank-${field.key}`}>{field.label}</Label>
                  <Input id={`bank-${field.key}`} value={bank[field.key] ?? ''} inputMode={field.inputMode} disabled={loading || busy !== null}
                    onChange={(event) => setBank((current) => ({ ...current, [field.key]: event.target.value }))} />
                  {field.hint && <p className="text-xs text-dark-700">{field.hint}</p>}
                </div>
              ))}
              <div className="space-y-1">
                <Label htmlFor="bank-instructions">Instrucciones</Label>
                <Textarea id="bank-instructions" value={bank.instructions ?? ''} rows={3} disabled={loading || busy !== null}
                  placeholder="Por ejemplo: enviá el comprobante a pagos@…"
                  onChange={(event) => setBank((current) => ({ ...current, instructions: event.target.value }))} />
              </div>
              {bankMessage && <OwnerNotice error={bankMessage.error} message={bankMessage.text} />}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-dark-700">{updatedAt ? `Actualizado ${instantText(updatedAt)}` : 'Sin datos guardados'}</span>
                <Button type="submit" disabled={loading || busy !== null}>{busy === 'bank' ? 'Guardando…' : 'Guardar datos'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Destinatarios de avisos</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={(event) => void saveRecipients(event)} noValidate>
              <p className="text-sm text-dark-700">Reciben un email cuando un club elige transferencia o completa el alta. Un email por línea, hasta {MAX_RECIPIENTS}.</p>
              <div className="space-y-1">
                <Label htmlFor="recipients">Emails</Label>
                <Textarea id="recipients" value={recipientText} rows={5} disabled={loading || busy !== null}
                  onChange={(event) => setRecipientText(event.target.value)} />
              </div>
              <p className="text-xs text-dark-700">
                {recipients?.defaults.length
                  ? `Si la lista queda vacía usamos los del entorno: ${recipients.defaults.join(', ')}.`
                  : 'Si la lista queda vacía no hay destinatarios por defecto: los avisos quedan solo en la bandeja.'}
              </p>
              {recipients && <p className="text-xs text-dark-700">Hoy reciben: {recipients.effective.length ? recipients.effective.join(', ') : 'nadie'}.</p>}
              {recipientMessage && <OwnerNotice error={recipientMessage.error} message={recipientMessage.text} />}
              <div className="flex justify-end">
                <Button type="submit" disabled={loading || busy !== null}>{busy === 'recipients' ? 'Guardando…' : 'Guardar destinatarios'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </OwnerShell>
  )
}
