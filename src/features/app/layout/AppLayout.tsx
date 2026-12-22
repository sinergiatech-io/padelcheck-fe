import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { AppTopbar } from './components/AppTopbar'
import { AppBottomNav } from './components/AppBottomNav'
import { getEventIdFromAppPath } from '@/features/app/events/event-route'

/**
 * Player shell: same mobile-style column as the club area on every viewport (full-width dark top bar,
 * centered `max-w-xl` content, dark bottom nav). There are no desktop designs, so desktop mirrors mobile.
 */
export default function AppLayout() {
  const { destination } = useAuth()
  const { pathname } = useLocation()
  const playerShell = destination?.kind === 'player'
  const profile = playerShell && /^\/app\/(settings(?:\/|$)|players\/[^/]+)/.test(pathname)
  const profileFullScreen = profile && (/^\/app\/settings\//.test(pathname) || /\/(history|results)$/.test(pathname))
  const officialResults = playerShell && /\/results$/.test(pathname)
  const eventDetail = Boolean(getEventIdFromAppPath(pathname))

  if (destination?.kind === 'club') {
    if (/^\/app\/settings\/security(?:\/password)?$/.test(pathname)) return <div className="min-h-screen bg-[#fefefe] p-4"><Outlet /></div>
    return <Outlet />
  }

  return (
    <div className={officialResults || eventDetail ? 'flex min-h-screen flex-col bg-[#f6f6f6]' : profile ? 'flex min-h-screen flex-col bg-[#FEFEFE]' : 'flex min-h-screen flex-col bg-background'}>
      {profile ? null : (
        <div className={eventDetail ? 'sticky top-0 z-40' : undefined}>
          <AppTopbar />
        </div>
      )}
      <main className={playerShell && !profileFullScreen ? 'flex-1 p-4 pb-24' : 'flex-1 p-4'}>
        <Outlet />
      </main>
      {playerShell && !profileFullScreen ? <AppBottomNav /> : null}
    </div>
  )
}
