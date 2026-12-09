import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { AppSidebar } from './components/AppSidebar'
import { AppTopbar } from './components/AppTopbar'
import { AppBottomNav } from './components/AppBottomNav'
import { getEventIdFromAppPath } from '@/features/app/events/event-route'

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { destination } = useAuth()
  const { pathname } = useLocation()
  const playerShell = destination?.kind === 'player'
  const profile = playerShell && /^\/app\/(settings(?:\/|$)|players\/[^/]+)/.test(pathname)
  const profileFullScreen = profile && (/^\/app\/settings\//.test(pathname) || /\/(history|results)$/.test(pathname))
  const eventDetail = Boolean(getEventIdFromAppPath(pathname))

  if (destination?.kind === 'club') return <Outlet />

  return (
    <div className={profile ? 'flex min-h-screen bg-[#FEFEFE] md:bg-background' : eventDetail ? 'flex min-h-screen bg-[#f6f6f6]' : 'flex min-h-screen bg-background'}>
      <AppSidebar mobileOpen={sidebarOpen} onMobileOpenChange={setSidebarOpen} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className={profile ? 'hidden md:block' : eventDetail ? 'sticky top-0 z-40' : undefined}>
          <AppTopbar onOpenSidebar={() => setSidebarOpen(true)} />
        </div>
        <main className={playerShell && !profileFullScreen ? 'flex-1 p-4 pb-24 md:p-6' : 'flex-1 p-4 md:p-6'}>
          <Outlet />
        </main>
      </div>
      {playerShell && !profileFullScreen ? <AppBottomNav /> : null}
    </div>
  )
}
