import { safeInternalPath } from '../access-destination'
import type { AccessActivity } from '../api/google'
const key = 'padelcheck.google-restart'
type Restart = { intent?: AccessActivity; returnPath: string | null; expires: number }
export function rememberGoogleRestart(intent?: AccessActivity, returnPath?: string | null) {
  try { localStorage.setItem(key, JSON.stringify({ intent, returnPath: safeInternalPath(returnPath), expires: Date.now() + 30 * 60_000 })) } catch { /* Storage is optional. */ }
}
export function googleRestartPath(): string {
  try {
    const raw = localStorage.getItem(key)
    const value = raw ? JSON.parse(raw) as Restart : undefined
    localStorage.removeItem(key)
    if (!value || value.expires < Date.now()) return '/login'
    const path = value.intent === 'PLAYER' ? '/register/player' : value.intent === 'CLUB' ? '/register/club' : '/login'
    const destination = safeInternalPath(value.returnPath)
    return path + (destination ? `?returnUrl=${encodeURIComponent(destination)}` : '')
  } catch { return '/login' }
}
