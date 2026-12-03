import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { ownerApi, ownerError, type OwnerNotification } from './api'
import { instantText, mediumText, noticeTitle } from './owner-model'
import { OwnerNotice, OwnerShell } from './OwnerShell'

/** KAN-270: in-app inbox of owner notices (transfer requests and completed club sign-ups). */
export function OwnerNoticesPage() {
  const [items, setItems] = useState<OwnerNotification[] | null>(null)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setItems(await ownerApi.notifications(unreadOnly))
    } catch (caught) {
      setError(ownerError(caught))
      setItems([])
    }
  }, [unreadOnly])

  useEffect(() => { void load() }, [load])

  async function markRead(id: string) {
    setBusyId(id)
    setError(null)
    try {
      const updated = await ownerApi.markRead(id)
      setItems((current) => (current ?? [])
        .map((item) => item.id === id ? { ...item, readAt: updated.readAt ?? new Date().toISOString() } : item)
        .filter((item) => !unreadOnly || !item.readAt))
    } catch (caught) {
      setError(ownerError(caught))
    } finally {
      setBusyId(null)
    }
  }

  const unread = items?.filter((item) => !item.readAt).length ?? 0
  return (
    <OwnerShell title="Avisos">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-dark-700">{items === null ? 'Cargando avisos…' : `${unread} sin leer`}</p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={unreadOnly} onChange={(event) => setUnreadOnly(event.target.checked)} className="h-4 w-4 accent-[#120F18]" />
          Solo sin leer
        </label>
      </div>
      {error && <OwnerNotice error message={error} />}
      {items?.length === 0 && !error && <p className="text-sm text-dark-700">{unreadOnly ? 'No hay avisos sin leer.' : 'Todavía no hay avisos.'}</p>}
      <ul className="space-y-3">
        {items?.map((item) => {
          const medium = mediumText(item.paymentMedium)
          return (
            <li key={item.id} className={`rounded-md border bg-surface p-4 ${item.readAt ? 'border-divider' : 'border-[#120F18]'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    {!item.readAt && <span className="rounded-full bg-[#C9CF38] px-2 py-0.5 text-xs font-semibold text-[#120F18]">Nuevo</span>}
                    {item.clubName ?? 'Club'} · {noticeTitle(item.type)}
                  </p>
                  <p className="text-sm text-dark-700">
                    {item.planCode ? `Plan ${item.planCode}` : 'Sin plan'}{medium ? ` · ${medium}` : ''} · {instantText(item.createdAt)}
                  </p>
                  <Link to={`/owner?club=${encodeURIComponent(item.clubId)}`} className="text-sm font-medium underline underline-offset-4">Ver club</Link>
                </div>
                {item.readAt
                  ? <span className="text-xs text-dark-700">Leído {instantText(item.readAt)}</span>
                  : <Button variant="secondary" disabled={busyId !== null} onClick={() => void markRead(item.id)}>{busyId === item.id ? 'Guardando…' : 'Marcar como leído'}</Button>}
              </div>
            </li>
          )
        })}
      </ul>
    </OwnerShell>
  )
}
