/* Browser verification; start Vite and provide Playwright and CHROME_PATH. */
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

async function main() {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined })
  try {
    const page = await browser.newPage({ viewport: { width: 402, height: 850 } })
    await page.goto(process.env.TEST_URL || 'http://127.0.0.1:5173/register/player')
    const age = page.getByRole('combobox', { name: '¿El jugador tiene menos de 18 años?' })
    const terms = page.locator('label').filter({ hasText: 'Acepto las Condiciones del Servicio' }).locator('input[type=checkbox]')
    await terms.check()
    await age.click()
    await page.getByRole('option', { name: 'No', exact: true }).click()
    assert.equal(await terms.isChecked(), false, 'changing age clears prior acceptance')
    assert.equal(await page.getByRole('checkbox').count(), 1, 'adult sees one acceptance')
    assert.equal(await page.getByText('Acepto que PadelCheck muestre mi nombre y apellido', { exact: false }).count(), 1)
    await terms.check()
    if (process.env.SCREENSHOT_PATH) await page.screenshot({ path: process.env.SCREENSHOT_PATH, fullPage: true })
    await age.click()
    await page.getByRole('option', { name: 'Sí', exact: true }).click()
    assert.equal(await terms.isChecked(), false, 'changing from adult clears acceptance')
    assert.equal(await page.getByText('Solicito que PadelCheck gestione la autorización', { exact: false }).count(), 1)
    const minor = page.locator('label').filter({ hasText: 'Solicito que PadelCheck gestione la autorización' }).locator('input[type=checkbox]')
    assert.equal(await minor.isChecked(), false, 'minor request starts unchecked')
    assert.equal(await terms.evaluate((element, other) => !!(element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING), await minor.elementHandle()), true, 'terms precede the minor request')
    if (process.env.MINOR_SCREENSHOT_PATH) await minor.scrollIntoViewIfNeeded().then(() => page.screenshot({ path: process.env.MINOR_SCREENSHOT_PATH }))
    await minor.check()
    assert.equal(await terms.isChecked(), false, 'minor request is independent of terms')
    await terms.check()
    assert.equal(await minor.isChecked(), true, 'accepting terms preserves the optional choice')
    assert.equal(await page.getByText('Acepto que PadelCheck muestre mi nombre y apellido', { exact: false }).count(), 0)
    await age.click()
    await page.getByRole('option', { name: 'No sé', exact: true }).click()
    assert.equal(await page.getByRole('checkbox').count(), 1, 'unknown age has no publication decision')
    assert.equal(await page.getByText('Acepto que PadelCheck muestre mi nombre y apellido', { exact: false }).count(), 0)
    let invitedAge = 'MINOR'
    await page.route('**/auth/player-invitation/inspect', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ passwordAction: 'CREATE_PASSWORD', ageDeclaration: invitedAge }) }))
    for (const initialAge of ['MINOR', 'UNKNOWN']) {
      invitedAge = initialAge
      await page.goto('http://127.0.0.1:5173/activate-player?token=synthetic')
      if (initialAge === 'UNKNOWN') {
        const invitationAge = page.getByRole('combobox', { name: '¿El jugador tiene menos de 18 años?' })
        await invitationAge.click()
        await page.getByRole('option', { name: 'Sí', exact: true }).click()
      }
      const invitationTerms = page.locator('label').filter({ hasText: 'Acepto las Condiciones del Servicio' }).locator('input[type=checkbox]')
      const invitationMinor = page.locator('label').filter({ hasText: 'Solicito que PadelCheck gestione la autorización' }).locator('input[type=checkbox]')
      await invitationMinor.waitFor()
      assert.equal(await invitationTerms.isChecked(), false)
      assert.equal(await invitationMinor.isChecked(), false)
      assert.equal(await invitationTerms.evaluate((element, other) => !!(element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING), await invitationMinor.elementHandle()), true, `invitation ${initialAge}: terms precede optional request`)
      await invitationMinor.check()
      assert.equal(await invitationTerms.isChecked(), false)
    }
    console.log('Adult, minor and unknown-age registration checks passed.')
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
