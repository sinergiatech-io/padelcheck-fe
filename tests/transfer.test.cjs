const { test } = require('node:test'), assert = require('node:assert/strict')
const lib = require(process.env.TRANSFER_BUNDLE)

test('bank details keep only saved fields and never invent placeholders', () => {
  const details = lib.parseBankDetails({ accountHolder: ' Padel Check SRL ', cbuCvu: '0000003100010000000001', alias: '', bankName: null, cuit: '30712345678', instructions: '   ' })
  assert.deepEqual(details, { accountHolder: 'Padel Check SRL', cbuCvu: '0000003100010000000001', alias: null, bankName: null, cuit: '30712345678', instructions: null })
  assert.deepEqual(lib.bankRows(details).map(row => [row.label, row.copy]), [['Titular', false], ['CBU/CVU', true], ['CUIT', true]])
  assert.equal(lib.canTransfer(details), true)
  assert.equal(lib.canTransfer(lib.parseBankDetails(null)), false)
  assert.equal(lib.canTransfer(lib.parseBankDetails({ alias: 'padel.check' })), true)
  assert.deepEqual(lib.parseBankDetails(undefined), lib.EMPTY_BANK_DETAILS)
})

test('transfer request parsing accepts only PRO/ELITE paid by transfer', () => {
  const ok = lib.parseTransferRequest({ planCode: 'ELITE', paymentMedium: 'TRANSFER', status: 'PENDING_PAYMENT', bankDetails: { alias: 'padel.check' } })
  assert.equal(ok.planCode, 'ELITE'); assert.equal(ok.bankDetails.alias, 'padel.check'); assert.equal(ok.bankDetails.cbuCvu, null)
  assert.equal(lib.parseTransferRequest({ planCode: 'FREE', paymentMedium: 'TRANSFER' }), null)
  assert.equal(lib.parseTransferRequest({ planCode: 'PRO', paymentMedium: 'MERCADO_PAGO' }), null)
  assert.equal(lib.parseTransferRequest('nope'), null)
  assert.equal(lib.parseTransferRequest({ planCode: 'PRO', bankDetails: null }).bankDetails.alias, null)
})

test('medium options are Mercado Pago and transfer only; labels are Spanish', () => {
  assert.deepEqual(lib.MEDIUM_OPTIONS.map(option => option.value), ['MERCADO_PAGO', 'TRANSFER'])
  assert.equal(lib.mediumLabel('TRANSFER'), 'Transferencia')
  assert.equal(lib.mediumLabel('CASH'), null)
  assert.equal(lib.mediumText('MERCADO_PAGO'), 'Mercado Pago')
  assert.equal(lib.mediumActionLabel('TRANSFER', 'Continuar al pago'), 'Ver datos para transferir')
  assert.equal(lib.mediumActionLabel('MERCADO_PAGO', 'Continuar al pago'), 'Continuar al pago')
  assert.equal(lib.mediumActionLabel('MERCADO_PAGO', 'Pedir cotización'), 'Pedir cotización')
  assert.equal(lib.mediumActionLabel(null, 'Continuar al pago'), 'Continuar')
})

test('recipients: trimmed, case-insensitive unique, invalid entries reported', () => {
  const parsed = lib.parseRecipients(' ops@padelcheck.com\nOPS@padelcheck.com, finanzas@padelcheck.com;  nope  \n\n')
  assert.deepEqual(parsed.emails, ['ops@padelcheck.com', 'finanzas@padelcheck.com'])
  assert.deepEqual(parsed.invalid, ['nope'])
  assert.deepEqual(lib.parseRecipients('   '), { emails: [], invalid: [] })
  assert.equal(lib.MAX_RECIPIENTS, 20)
})

test('owner notice copy and pending request line', () => {
  assert.equal(lib.noticeTitle('TRANSFER_REQUESTED'), 'Eligió pagar por transferencia')
  assert.equal(lib.noticeTitle('ONBOARDING_COMPLETED'), 'Completó el alta')
  assert.equal(lib.pendingLine({ planCode: 'ELITE', paymentMedium: 'TRANSFER' }), 'Pidió ELITE · Transferencia')
  assert.equal(lib.pendingLine({ planCode: 'PRO', paymentMedium: null }), 'Pidió PRO')
  assert.equal(lib.pendingLine(null), null)
  assert.match(lib.instantText('2026-12-03T17:34:00Z'), /14:34/, 'shown in Buenos Aires time')
  assert.equal(lib.instantText(null), '')
})
