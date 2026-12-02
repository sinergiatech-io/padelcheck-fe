import { Outlet, useMatch } from 'react-router-dom'
import { ROUTES } from '@/lib/constants'
import { PublicHeader } from '../components/PublicHeader'
import { PublicFooter } from '../components/PublicFooter'
import { ResponsivePublicFooter, ResponsivePublicHeader } from '../components/ResponsivePublicShell'

export default function PublicLayout() {
  const isHome = useMatch({ path: ROUTES.home, end: true }) !== null

  return (
    <div className="flex min-h-screen flex-col">
      {isHome && <ResponsivePublicHeader />}
      <div className={isHome ? 'hidden lg:contents' : 'contents'}><PublicHeader /></div>
      <main className="flex-1 bg-background">
        <Outlet />
      </main>
      <div className={isHome ? 'hidden lg:contents' : 'contents'}><PublicFooter /></div>
      {isHome && <ResponsivePublicFooter />}
    </div>
  )
}
