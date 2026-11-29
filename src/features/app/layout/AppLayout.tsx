import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { AppSidebar } from './components/AppSidebar'
import { AppTopbar } from './components/AppTopbar'
import { AppBottomNav } from './components/AppBottomNav'

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { destination } = useAuth()
  const { pathname } = useLocation()
  const playerShell = destination?.kind === 'player'
  const profile = playerShell && /^\/app\/(settings(?:\/|$)|players\/[^/]+)/.test(pathname)
  const profileFullScreen = profile && (/^\/app\/settings\//.test(pathname) || /\/(history|results)$/.test(pathname))

  if (destination?.kind === 'club') return <Outlet />

  return (
    <div className={profile ? 'flex min-h-screen bg-[#FEFEFE] md:bg-background' : 'flex min-h-screen bg-background'}>
      <AppSidebar mobileOpen={sidebarOpen} onMobileOpenChange={setSidebarOpen} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className={profile ? 'hidden md:block' : undefined}>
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
