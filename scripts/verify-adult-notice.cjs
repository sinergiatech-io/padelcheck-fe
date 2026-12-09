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
    assert.equal(await page.getByText('Solicitar la autorización', { exact: false }).count(), 1)
    assert.equal(await page.getByText('Acepto que PadelCheck muestre mi nombre y apellido', { exact: false }).count(), 0)
    await age.click()
    await page.getByRole('option', { name: 'No sé', exact: true }).click()
    assert.equal(await page.getByRole('checkbox').count(), 1, 'unknown age has no publication decision')
    assert.equal(await page.getByText('Acepto que PadelCheck muestre mi nombre y apellido', { exact: false }).count(), 0)
    console.log('Adult, minor and unknown-age registration checks passed.')
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
