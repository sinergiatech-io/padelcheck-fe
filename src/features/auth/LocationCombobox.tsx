import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import chevron from '@/assets/auth/register-chevron.svg?url'
import { Input } from '@/components/ui/input'

type LocationOption = { id: string; name: string }

function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}

export function LocationCombobox({ id, label, options, value, onChange, disabled, placeholder, error, className }: {
  id: string
  label: string
  options: LocationOption[]
  value: string
  onChange: (id: string) => void
  disabled: boolean
  placeholder: string
  error?: string
  className: string
}) {
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState<string | null>(null)
  const [activeIndex, setActiveIndex] = useState(-1)
  const expanded = open && !disabled
  const selected = options.find(option => option.id === value)
  const search = normalize(query ?? '')
  const visible = search ? options.filter(option => normalize(option.name).includes(search)) : options
  const listId = `${id}-options`

  useLayoutEffect(() => {
    if (expanded) list.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' })
  }, [expanded, activeIndex])

  function close() {
    setOpen(false)
    setQuery(null)
    setActiveIndex(-1)
  }

  function choose(option: LocationOption) {
    onChange(option.id)
    close()
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape' && expanded) {
      event.preventDefault()
      close()
    }
    if (event.key === 'Enter' && expanded) {
      event.preventDefault()
      const option = visible[activeIndex] ?? (visible.length === 1 ? visible[0] : undefined)
      if (option) choose(option)
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      if (!visible.length) return
      const next = event.key === 'ArrowDown'
        ? Math.min(activeIndex + 1, visible.length - 1)
        : activeIndex < 0 ? visible.length - 1 : Math.max(activeIndex - 1, 0)
      setActiveIndex(next)
    }
  }

  return <div>
    <div className="relative">
      <Input ref={input} id={id} role="combobox" aria-autocomplete="list" aria-expanded={expanded}
        aria-controls={listId} aria-activedescendant={expanded && visible[activeIndex] ? `${listId}-${visible[activeIndex].id}` : undefined}
        aria-required="true" aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
        autoComplete="off" disabled={disabled} value={expanded && query !== null ? query : selected?.name ?? ''}
        placeholder={placeholder} className={`${className} pr-12 placeholder:text-[#605E64]`}
        onFocus={event => event.currentTarget.select()}
        onClick={event => { if (!expanded) event.currentTarget.select(); setOpen(true) }}
        onBlur={close} onKeyDown={handleKey}
        onChange={event => { setQuery(event.target.value); setActiveIndex(-1); setOpen(true) }} />
      <button type="button" tabIndex={-1} aria-label={`Mostrar opciones de ${label.toLowerCase()}`} disabled={disabled}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center" onMouseDown={event => event.preventDefault()}
        onClick={() => { if (expanded) close(); else { input.current?.focus(); setOpen(true) } }}>
        <img src={chevron} alt="" />
      </button>
    </div>
    <ul id={listId} ref={list} role="listbox" aria-label={label} hidden={!expanded}
      className="mt-1 max-h-48 overflow-y-auto rounded-md border border-divider bg-surface p-1 text-dark-900 shadow-md">
      {expanded && visible.map((option, index) => <li key={option.id} id={`${listId}-${option.id}`} role="option" aria-selected={option.id === value}
        className={`flex min-h-11 cursor-pointer items-center rounded-sm px-3 text-sm hover:bg-primary-100/80 ${index === activeIndex ? 'bg-primary-100/80' : ''} ${option.id === value ? 'font-semibold' : ''}`}
        onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}>{option.name}</li>)}
    </ul>
    {expanded && !visible.length && <p role="status" className="px-3 text-sm text-[#605E64]">Sin coincidencias</p>}
  </div>
}
