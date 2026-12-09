import { useCallback, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export const TERMS_VERSION = 'terms-club-pilot-2'
export const PLAYER_TERMS_VERSION = 'terms-player-publication-pilot-2'
export type AgeDeclaration = '' | 'ADULT' | 'MINOR' | 'UNKNOWN'
export const SELF_PUBLICATION_TEXT = 'Autorizo a PadelCheck a mostrar mi nombre y apellido junto con mi participación, '
  + 'resultados, puntos y posición en torneos y rankings públicos, incluidos los torneos que queden como histórico. '
  + 'Puedo retirar esta autorización escribiendo a soporte@padelcheck.com.ar.'

export function ConsentCheckbox({ checked, onChange, disabled, children }: {
  checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; children: ReactNode
}) {
  return <label className="flex min-h-11 items-start gap-3 py-2 text-sm leading-5">
    <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)}
      disabled={disabled} className="mt-1 size-4 shrink-0 accent-[#C9CF38]" />
    <span>{children}</span>
  </label>
}

export function TermsCheckbox({ checked, onChange, disabled, adultNotice = false }: {
  checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; adultNotice?: boolean
}) {
  return <ConsentCheckbox checked={checked} onChange={onChange} disabled={disabled}>
    Acepto las <Link className="underline" target="_blank" rel="noopener" to="/condiciones-del-servicio/v2">Condiciones del Servicio</Link>.
    Consultá la <Link className="underline" target="_blank" rel="noopener" to="/privacidad/v2">Política de Privacidad</Link>.
    {adultNotice && <strong className="mt-2 block">Acepto que PadelCheck muestre mi nombre y apellido junto con mi participación, resultados, puntos y posición en torneos y rankings públicos, incluso en torneos históricos. Puedo solicitar que se oculte escribiendo a soporte@padelcheck.com.ar.</strong>}
  </ConsentCheckbox>
}

export function PlayerPrivacyFields({ age, setAge, requested, setRequested, self, disabled, error }: {
  age: AgeDeclaration; setAge: (value: AgeDeclaration) => void; self?: boolean
  requested: boolean; setRequested: (value: boolean) => void; disabled?: boolean; error?: string
}) {
  const [portalContainer, setPortalContainer] = useState<HTMLDialogElement | null>(null)
  const setContainer = useCallback((node: HTMLDivElement | null) => {
    setPortalContainer(node?.closest('dialog') ?? null)
  }, [])
  return <div ref={setContainer} className="grid gap-2">
    <span className="text-sm font-medium">¿El jugador tiene menos de 18 años?</span>
    <Select value={age} onValueChange={value => { setAge(value as AgeDeclaration); setRequested(false) }} disabled={disabled}>
      <SelectTrigger aria-label="¿El jugador tiene menos de 18 años?" aria-invalid={!!error} aria-required="true"
        className="h-14 rounded-lg border-[#929195] bg-white px-4">
        <SelectValue placeholder="Seleccioná una opción" />
      </SelectTrigger>
      <SelectContent portalContainer={portalContainer}>
        <SelectItem value="MINOR">Sí</SelectItem><SelectItem value="ADULT">No</SelectItem><SelectItem value="UNKNOWN">No sé</SelectItem>
      </SelectContent>
    </Select>
    {error && <p role="alert" className="text-sm text-[#AA3030]">{error}</p>}
    {!self && <PlayerPublicationChoice age={age} requested={requested} setRequested={setRequested} disabled={disabled} />}
  </div>
}

export function PlayerPublicationChoice({ age, requested, setRequested, disabled }: {
  age: AgeDeclaration; requested: boolean; setRequested: (checked: boolean) => void; self?: boolean; disabled?: boolean
}) {
  if (age !== 'MINOR') return null
  return <ConsentCheckbox checked={requested} onChange={setRequested} disabled={disabled}>
      Solicito que PadelCheck gestione la autorización para publicar el nombre y apellido del jugador junto con su participación, resultados, puntos y posición en torneos y rankings públicos.
      PadelCheck verificará quién puede autorizar y le enviará un enlace para confirmar su decisión.
  </ConsentCheckbox>
}
