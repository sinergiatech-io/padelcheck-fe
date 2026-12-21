import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { pairLabel, type PairSwap, type ZonePairSelection, type zonesFor } from './match-fixture'
import { useModalDialog } from '@/lib/modal-dialog'
import { NativeSelect } from '@/components/ui/native-select'

type Zones = ReturnType<typeof zonesFor>
const selectClass = 'mt-1 h-[42px] w-full rounded-lg border border-[#d5d5d5] bg-white px-2.5 text-[#120f18]'

export function PairSwapDialog({ zones, unavailableZones, blocked, busy, save, close }: {
  zones: Zones
  unavailableZones: string[]
  blocked: string | null
  busy: boolean
  save: (selection: PairSwap) => Promise<string | null>
  close: (saved?: boolean) => void
}) {
  const element = useRef<HTMLDialogElement>(null)
  const title = useId()
  const [firstValue, setFirstValue] = useState('')
  const [secondValue, setSecondValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  useModalDialog(element)

  const first = selectedPair(zones, firstValue)
  const otherZones = zones.filter(zone => zone.id !== first?.zoneId)
  const second = selectedPair(otherZones, secondValue)

  async function submit() {
    if (busy || blocked || !first || !second) return
    setError(null)
    const failure = await save({ first, second })
    if (failure) setError(failure)
    else close(true)
  }

  return <dialog ref={element} aria-labelledby={title} aria-busy={busy}
    onCancel={event => { event.preventDefault(); if (!busy) close() }}
    className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[335px] rounded-2xl bg-white p-0 text-[#120f18] shadow-lg backdrop:bg-black/45">
    <form className="space-y-4 p-5" onSubmit={event => { event.preventDefault(); void submit() }}>
      <h2 id={title} className="font-semibold">Intercambiar parejas</h2>
      <p className="text-sm text-[#605e64]">Cada pareja hereda los rivales, horarios y canchas del lugar que pasa a ocupar.</p>
      {!blocked && unavailableZones.length > 0 && <p className="text-sm text-[#605e64]">
        Zonas con un partido en curso, resultado o walkover: {unavailableZones.join(', ')}.
      </p>}
      {(error || blocked) && <p role="alert" className="rounded-lg border border-[#fac5c5] bg-[#fdecec] p-3 text-sm">{error ?? blocked}</p>}
      <fieldset disabled={busy || !!blocked} className="space-y-3 text-sm text-[#687284]">
        <label className="block">{selectionLabel('Primera pareja', zones, first)}
          <NativeSelect className={selectClass} required value={first ? firstValue : ''} onChange={event => {
            setFirstValue(event.target.value)
            setSecondValue('')
            setError(null)
          }}>
            <option value="">Elegí una pareja</option>
            <PairOptions zones={zones} />
          </NativeSelect>
        </label>
        <label className="block">{selectionLabel('Segunda pareja', zones, second)}
          <NativeSelect className={selectClass} required disabled={!first} value={first && second ? secondValue : ''} onChange={event => {
            setSecondValue(event.target.value)
            setError(null)
          }}>
            <option value="">Elegí una pareja de otra zona</option>
            <PairOptions zones={otherZones} />
          </NativeSelect>
        </label>
      </fieldset>
      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" className="h-[42px] flex-1 rounded-xl"
          disabled={busy} onClick={() => close()}>Cancelar</Button>
        <Button type="submit" className="h-[42px] flex-1 rounded-xl" loading={busy}
          disabled={busy || !!blocked || !first || !second}>Confirmar</Button>
      </div>
    </form>
  </dialog>
}

function selectedPair(zones: Zones, value: string): ZonePairSelection | undefined {
  const [zoneId, pairId] = value.split('/')
  if (zones.some(zone => zone.id === zoneId && zone.pairs.has(pairId))) return { zoneId, pairId }
}

function selectionLabel(label: string, zones: Zones, selection?: ZonePairSelection) {
  const zone = zones.find(zone => zone.id === selection?.zoneId)
  return zone ? label + ' · ' + zone.name : label
}

function PairOptions({ zones }: { zones: Zones }) {
  return zones.map(zone => <optgroup key={zone.id} label={zone.name}>
    {[...zone.pairs.values()].map(pair => <option key={pair.id} value={zone.id + '/' + pair.id}>{pairLabel(pair)}</option>)}
  </optgroup>)
}
