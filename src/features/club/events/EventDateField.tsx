import { useId, type SyntheticEvent } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export function EventDateField({
  label, value, onValueChange, className, labelClassName, type = 'date',
  required, showRequired, min, disabled,
}: {
  label: string
  value: string
  onValueChange: (value: string) => void
  className: string
  labelClassName: string
  type?: 'date' | 'datetime-local'
  required?: boolean
  showRequired?: boolean
  min?: string
  disabled?: boolean
}) {
  const id = useId()

  function syncValue(event: SyntheticEvent<HTMLInputElement>) {
    const next = event.currentTarget.value
    if (next !== value) onValueChange(next)
  }

  return <div className="min-w-0">
    <div className="flex items-baseline justify-between gap-2">
      <label htmlFor={id} className={labelClassName}>
        {label}{showRequired && <span aria-hidden className="text-red-600"> *</span>}
      </label>
      {value && <button type="button" aria-label={'Borrar: ' + label} disabled={disabled}
        className="rounded px-2 text-xs text-[#605e64] underline underline-offset-2 disabled:opacity-50"
        onClick={() => onValueChange('')}>Borrar</button>}
    </div>
    <Input id={id} type={type} value={value} min={min} required={required} disabled={disabled}
      className={cn(className, 'event-date-input block min-h-0 min-w-0 max-w-full appearance-none box-border py-0 text-left')}
      onInput={syncValue} onChange={syncValue} onBlur={syncValue} />
  </div>
}
