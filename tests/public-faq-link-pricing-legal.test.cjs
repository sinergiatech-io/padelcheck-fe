const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')

const SHELL = 'src/features/public/shared/components/ResponsivePublicShell.tsx'
const CSS = 'src/features/public/shared/components/public-shell.css'
const PRICING_SHELL = 'src/features/public/pricing/components/PricingShell.tsx'

// Extracts the body of a top-level "export function Name(" ... up to the next top-level "export function".
function exportedFunction(src, name) {
  const start = src.indexOf('export function ' + name + '(')
  assert.notEqual(start, -1, name + ' no existe')
  const next = src.indexOf('\nexport function ', start + 1)
  return src.slice(start, next === -1 ? src.length : next)
}

// Returns the declarations of every rule block whose selector list matches, including inside @media.
function declarationsFor(css, selectorTest) {
  const out = []
  const re = /([^{}]+)\{([^{}]*)\}/g
  let m
  while ((m = re.exec(css))) {
    const selector = m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim()
    if (selector.startsWith('@')) continue
    if (selectorTest(selector)) out.push({ selector, body: m[2] })
  }
  return out
}

test('desktop: «Preguntas frecuentes» del nav público es un enlace a /#preguntas-frecuentes (KAN-209)', () => {
  const src = read(SHELL)
  const nav = exportedFunction(src, 'PublicNavigationLinks')
  assert.match(src, /const homeQuestions = ROUTES\.home \+ '#' \+ HOME_QUESTIONS_ID/)
  const constants = read('src/lib/constants.ts')
  assert.match(constants, /HOME_QUESTIONS_ID = 'preguntas-frecuentes'/)
  assert.match(constants, /home: '\/'/)

  // No inert placeholder anywhere in the public nav.
  assert.doesNotMatch(nav, /public-site-nav-pending/, 'el nav público todavía tiene el placeholder inerte')
  assert.doesNotMatch(nav, /<span[^>]*>\s*Preguntas frecuentes\s*<\/span>/, 'FAQ se renderiza como texto, no como enlace')
  assert.doesNotMatch(nav, /aria-disabled/)

  const faqLinks = nav.match(/<(?:Link|NavLink)\b[^>]*>\s*Preguntas frecuentes\s*<\/(?:Link|NavLink)>/g) ?? []
  assert.equal(faqLinks.length, 1, 'debe haber exactamente un enlace «Preguntas frecuentes» en el nav público')
  assert.match(faqLinks[0], /to=\{homeQuestions\}/)

  // Desktop (>=1024px) must not hide that link.
  const faqClass = (faqLinks[0].match(/className="([^"]*)"/) ?? [])[1] ?? ''
  const css = read(CSS)
  for (const cls of faqClass.split(/\s+/).filter(Boolean)) {
    for (const rule of declarationsFor(css, sel => sel.includes('.' + cls))) {
      assert.doesNotMatch(rule.body, /display\s*:\s*none/, 'desktop oculta el enlace FAQ: ' + rule.selector)
      assert.doesNotMatch(rule.body, /visibility\s*:\s*hidden/, 'desktop oculta el enlace FAQ: ' + rule.selector)
    }
  }
  // The mobile menu keeps the same destination.
  const mobile = exportedFunction(src, 'ResponsivePublicHeader')
  assert.match(mobile, /\{ to: homeQuestions, label: 'Preguntas frecuentes' \}/)
})

test('pricing mobile: el pie tiene los links legales «Condiciones del servicio» y «Privacidad»', () => {
  const src = read(PRICING_SHELL)
  const footer = exportedFunction(src, 'PricingFooter')
  const legal = [
    { to: '/condiciones-del-servicio', label: /Condiciones del [Ss]ervicio/ },
    { to: '/privacidad', label: /Privacidad/ },
  ]
  for (const { to, label } of legal) {
    const links = footer.match(/<Link\b[^>]*>[\s\S]*?<\/Link>/g) ?? []
    const listRefs = /\{[A-Z_]*(?:LEGAL|legal)[A-Z_]*\.map/.test(footer)
    const inFooter = links.some(l => (l.includes('"' + to + '"') || l.includes("'" + to + "'")) && label.test(l))
    const inList = listRefs && new RegExp("to: ['\"]" + to.replace(/\//g, '\\/') + "['\"], label: ['\"][^'\"]*").test(src)
      && (src.match(new RegExp("to: ['\"]" + to.replace(/\//g, '\\/') + "['\"], label: ['\"]([^'\"]*)")) ?? ['', ''])[1].match(label)
    assert.ok(inFooter || inList, 'falta el link legal ' + to + ' en el pie de pricing mobile')
  }
  // Pricing mobile footer is the one rendered below lg.
  assert.match(src, /<div className="lg:hidden"><PricingFooter \/><\/div>/)
})
