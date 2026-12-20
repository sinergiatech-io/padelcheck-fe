import radioOff from '@/assets/club-events/ranking-radio-off.svg'
import radioOn from '@/assets/club-events/ranking-radio-on.svg'

export function EventRankingChoice({ value, onChange, locked = false }: {
  value: boolean
  onChange: (value: boolean) => void
  locked?: boolean
}) {
  return <fieldset className="flex flex-col gap-2" disabled={locked}>
    <legend className="text-base font-semibold leading-6 text-[#100e16]">Ranking anual</legend>
    <RankingOption label="Suma puntos" selected={value} locked={locked} onSelect={() => onChange(true)} />
    <RankingOption label="No suma puntos" selected={!value} locked={locked} onSelect={() => onChange(false)} />
    <p className="text-sm font-medium leading-5 text-[#605e64]">
      {locked ? 'Quedó fija al abrir la inscripción.' : 'Se puede cambiar hasta abrir la inscripción.'}
    </p>
  </fieldset>
}

function RankingOption({ label, selected, locked, onSelect }: {
  label: string
  selected: boolean
  locked: boolean
  onSelect: () => void
}) {
  return <label className={'flex h-12 items-center justify-between rounded-[8px] pl-4 ' +
    (selected ? 'bg-[#fafaeb]' : 'bg-[#f5f5f5]') + (locked ? ' cursor-default opacity-[0.56]' : ' cursor-pointer')}>
    <span className="text-sm font-medium leading-5 text-[#120f18]">{label}</span>
    <span className="flex size-12 items-center justify-center">
      <img src={selected ? radioOn : radioOff} alt="" width={24} height={24} />
    </span>
    <input className="sr-only" type="radio" name="awards-ranking-points" checked={selected} disabled={locked} onChange={onSelect} />
  </label>
}
