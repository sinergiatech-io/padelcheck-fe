import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { apiClient } from '@/lib/api-client'
import { OwnerNotice, OwnerShell } from './OwnerShell'

const endpoint = '/owner/player-publication'
type PlayerReview = {
  playerId: string; firstName: string; lastName: string; ageDeclaration: 'MINOR' | 'UNKNOWN' | null;
  alias: string | null; pending: boolean; published: boolean
}

export function OwnerPlayerPublicationPage() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<PlayerReview[]>()
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const refresh = () => setAttempt(n => n + 1)
  useEffect(() => {
    const controller = new AbortController()
    setError(false)
    setItems(undefined)
    apiClient.get<PlayerReview[]>(endpoint + '?' + new URLSearchParams({ q: query }), { signal: controller.signal, cache: 'no-store' })
      .then(setItems).catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [query, attempt])
  return <OwnerShell title="Publicación de jugadores">
    <form className="mb-4 flex flex-wrap items-end gap-3" onSubmit={event => { event.preventDefault(); setQuery(search.trim()); refresh() }}>
      <label className="grid grow gap-2 text-sm">Nombre o email del jugador
        <Input value={search} onChange={event => setSearch(event.target.value)} maxLength={100} />
      </label>
      <Button type="submit">Buscar</Button>
    </form>
    {error && <OwnerNotice error message="No pudimos cargar los jugadores. Reintentá la búsqueda." />}
    {!items && !error && <p role="status">Cargando…</p>}
    {items?.length === 0 && <p role="status">No hay jugadores para mostrar.</p>}
    <div className="grid gap-4">{items?.map(item => <Review key={item.playerId} item={item} />)}</div>
  </OwnerShell>
}

function Review({ item }: { item: PlayerReview }) {
  const [alias, setAlias] = useState(item.alias ?? '')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [reference, setReference] = useState('')
  const [capacity, setCapacity] = useState('PLAYER')
  const [path, setPath] = useState('')
  const [published, setPublished] = useState(item.published)
  const [status, setStatus] = useState<{ error: boolean; message: string }>()
  const [busy, setBusy] = useState(false)
  const url = endpoint + '/' + item.playerId
  async function perform(action: () => Promise<void>, message: string) {
    setStatus(undefined)
    setBusy(true)
    try {
      await action()
      setStatus({ error: false, message })
    } catch {
      setStatus({ error: true, message: 'No pudimos guardar el cambio. Verificá los datos e intentá de nuevo.' })
    } finally {
      setBusy(false)
    }
  }
  return <section className="grid gap-4 rounded-lg border bg-white p-4">
    <h2 className="font-semibold">{item.firstName} {item.lastName}</h2>
    <p className="text-sm">{published ? 'Autorización vigente' : item.ageDeclaration !== 'MINOR' ? 'Edad pendiente de confirmar' : item.pending ? 'Autorización pendiente' : 'Sin autorización vigente'}</p>
    <form className="grid gap-2" onSubmit={event => {
      event.preventDefault()
      void perform(async () => { await apiClient.put(url + '/alias', { value: alias }) }, 'Alias guardado.')
    }}>
      <label className="grid gap-2 text-sm">Alias deportivo
        <Input value={alias} maxLength={40} onChange={event => setAlias(event.target.value)} disabled={busy}
          placeholder="Nombre reservado" />
      </label>
      <p className="text-sm">Usá un alias acordado con el jugador que preserve su identidad.</p>
      <Button type="submit" variant="secondary" disabled={busy}>Guardar alias</Button>
    </form>
    {item.ageDeclaration === 'MINOR' && !published && <form className="grid gap-3" onSubmit={event => {
      event.preventDefault()
      void perform(async () => {
        const result = await apiClient.post<{ path: string }>(url + '/review', { name, email, reference, capacity })
        setPath(new URL(result.path, window.location.origin).href)
      }, 'Enlace listo. Compartilo con la persona cuya identidad y facultad verificaste.')
    }}>
      <h3 className="font-medium">Acreditar a la persona que autoriza</h3>
      <label className="grid gap-2 text-sm">Nombre y apellido<Input required maxLength={200} value={name} onChange={event => setName(event.target.value)} /></label>
      <label className="grid gap-2 text-sm">Email verificado<Input required type="email" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label className="grid gap-2 text-sm">Facultad para autorizar
        <select className="rounded-md border p-2" value={capacity} onChange={event => setCapacity(event.target.value)}>
          <option value="PLAYER">El jugador puede autorizar</option><option value="LEGAL_GUARDIAN">Responsabilidad parental o tutela</option>
        </select>
      </label>
      <label className="grid gap-2 text-sm">Referencia de la revisión de PadelCheck<Input required maxLength={120} value={reference} onChange={event => setReference(event.target.value)} /></label>
      <Button type="submit" disabled={busy}>Generar enlace individual</Button>
      {path && <label className="grid gap-2 text-sm">Enlace para compartir<Input readOnly value={path} onFocus={event => event.target.select()} /></label>}
    </form>}
    {published && <Button variant="secondary" disabled={busy} onClick={() => {
      if (window.confirm('¿Retirar la autorización para publicar el nombre completo?')) {
        void perform(async () => { await apiClient.post(url + '/withdraw'); setPublished(false) }, 'Autorización retirada.')
      }
    }}>Retirar autorización</Button>}
    {status && <OwnerNotice error={status.error} message={status.message} />}
  </section>
}
