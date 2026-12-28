const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')

test('los buscadores de «Nueva inscripción» del club llevan la clase anti-zoom', () => {
  const src = read('src/features/club/events/DivisionRegistration.tsx')
  const inputs = src.match(/<input id=\{id\}[^>]*placeholder="Buscar jugador…"/g) ?? []
  assert.equal(inputs.length, 1, 'el buscador de jugador existe (se usa para Jugador 1 y Jugador 2)')
  for (const input of inputs) assert.match(input, /club-pair-touch-input/)
})

test('los campos y selects de «Crear jugador» llevan la clase anti-zoom', () => {
  const src = read('src/features/club/events/CreatePlayerForm.tsx')
  const controls = src.match(/<(?:input|NativeSelect) id=\{'club-invite-'[^>]*\n?[^>]*className=\{[^}]*\}/g) ?? []
  assert.equal(controls.length, 2, 'inputs de texto y selects')
  for (const c of controls) assert.match(c, /club-pair-touch-input/)
})

test('globals.css pone 16px en esos campos en mobile/touch, igual que el horario del club', () => {
  const css = read('src/styles/globals.css')
  const rule = /@media \(max-width: 767px\), \(pointer: coarse\) \{\s*\/\*[^*]*\*\/\s*input\.club-pair-touch-input,\s*select\.club-pair-touch-input \{\s*font-size: max\(1rem, 16px\);\s*\}/
  assert.match(css, rule)
  // Desktop conserva los 14px de text-sm.
  assert.match(read('src/features/club/events/DivisionRegistration.tsx'), /club-pair-touch-input min-w-0 flex-1 bg-transparent text-sm/)
  assert.match(read('src/features/club/events/CreatePlayerForm.tsx'), /const inputClass = '[^']*\btext-sm\b/)
})
