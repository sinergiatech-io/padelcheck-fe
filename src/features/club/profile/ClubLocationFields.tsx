import { useEffect, useState } from 'react'
import { apiClient } from '@/lib/api-client'
import { Input } from '@/components/ui/input'
import { LocationCombobox } from '@/features/auth/LocationCombobox'
import { fetchProvinceLocalities } from '@/features/auth/registration-location'
import type { LegacyLocation } from './club-profile-model'

type Province = { id: string; name: string }
type Locality = { id: string; name: string; provinceId: string }

const field = 'h-14 w-full rounded-lg border border-[#929195] bg-[#fefefe] px-4 text-sm font-medium shadow-none'

export function ClubLocationFields({
  provinceId, provinceName, localityId, localityName, legacy, disabled, errors, onProvince, onLocality,
}: {
  provinceId: string | null
  provinceName: string | null
  localityId: string | null
  localityName: string | null
  legacy?: LegacyLocation | null
  disabled?: boolean
  errors?: { province?: string; locality?: string }
  onProvince: (province: Province | null) => void
  onLocality: (locality: Locality | null) => void
}) {
  const [provinces, setProvinces] = useState<Province[]>([])
  const [localities, setLocalities] = useState<Locality[]>([])
  const [provinceStatus, setProvinceStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [localityStatus, setLocalityStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [localityAttempt, setLocalityAttempt] = useState(0)

  const loadProvinces = async () => {
    setProvinceStatus('loading')
    try {
      const value = await apiClient.get<{ items: Province[] }>('/locations/provinces?countryCode=AR', { timeoutMs: 15000 })
      setProvinces(value.items ?? [])
      setProvinceStatus('ready')
    } catch {
      setProvinceStatus('error')
    }
  }

  useEffect(() => { void loadProvinces() }, [])
  useEffect(() => {
    if (!provinceId) { setLocalities([]); setLocalityStatus('idle'); return }
    const controller = new AbortController()
    setLocalityStatus('loading')
    void fetchProvinceLocalities(apiClient, provinceId, controller.signal).then(items => {
      if (controller.signal.aborted) return
      setLocalities(items)
      setLocalityStatus('ready')
    }).catch(() => {
      if (controller.signal.aborted) return
      controller.abort()
      setLocalityStatus('error')
    })
    return () => controller.abort()
  }, [provinceId, localityAttempt])

  const provinceOptions = provinceId && provinceName && !provinces.some(p => p.id === provinceId)
    ? [{ id: provinceId, name: provinceName }, ...provinces] : provinces
  const matchingLocalities = localities.filter(l => l.provinceId === provinceId)
  const localityOptions = provinceId && localityId && localityName && !matchingLocalities.some(l => l.id === localityId)
    ? [{ id: localityId, name: localityName, provinceId }, ...matchingLocalities] : matchingLocalities

  const legacyLabel = legacy && (legacy.city || legacy.countryDivision)
    ? [legacy.city, legacy.countryDivision, legacy.country].filter(Boolean).join(', ')
    : null

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-base font-semibold">Ubicación del club</h2>
      {legacyLabel && !provinceId && (
        <div role="status" className="rounded-lg border border-[#f6de8d] bg-[#fff8e1] p-3 text-sm">
          Conservamos la ubicación anterior sin asociar: <strong>{legacyLabel}</strong>. Elegí provincia y localidad del catálogo para corregirla.
        </div>
      )}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium">País</label>
        <Input value="Argentina" disabled readOnly className={`${field} border-[#b6b5b7] bg-[#f7f7f7] text-[#605e64]`} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="club-province" className="text-sm font-medium">Provincia / jurisdicción<span aria-hidden className="text-[#ef4444]"> *</span></label>
        <LocationCombobox id="club-province" label="Provincia" options={provinceOptions} value={provinceId ?? ''}
          disabled={!!disabled || provinceStatus !== 'ready'} error={errors?.province} className={`${field} ${errors?.province ? 'border-[#ef4444]' : ''}`}
          placeholder={provinceStatus === 'loading' ? 'Cargando provincias…' : 'Seleccioná una provincia'}
          onChange={id => { if (id !== provinceId) onProvince(provinceOptions.find(p => p.id === id) ?? null) }} />
        {errors?.province && <p id="club-province-error" className="text-sm text-[#aa3030]">{errors.province}</p>}
        {provinceStatus === 'error' && <div role="alert" className="text-sm text-[#aa3030]">No pudimos cargar las provincias. <button type="button" className="underline" onClick={() => void loadProvinces()}>Reintentar</button></div>}
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="club-locality" className="text-sm font-medium">Localidad<span aria-hidden className="text-[#ef4444]"> *</span></label>
        <LocationCombobox key={provinceId} id="club-locality" label="Localidad" options={localityOptions} value={localityId ?? ''}
          disabled={!!disabled || !provinceId || localityStatus !== 'ready'} error={errors?.locality} className={`${field} ${errors?.locality ? 'border-[#ef4444]' : ''}`}
          placeholder={!provinceId ? 'Elegí primero una provincia' : localityStatus === 'loading' ? 'Cargando localidades…' : 'Seleccioná una localidad'}
          onChange={id => onLocality(localityOptions.find(l => l.id === id) ?? null)} />
        {errors?.locality && <p id="club-locality-error" className="text-sm text-[#aa3030]">{errors.locality}</p>}
        {provinceId && localityStatus === 'error' && <div role="alert" className="text-sm text-[#aa3030]">No pudimos cargar las localidades. <button type="button" className="underline" onClick={() => setLocalityAttempt(attempt => attempt + 1)}>Reintentar</button></div>}
      </div>
    </section>
  )
}
