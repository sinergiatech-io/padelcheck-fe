import { renderToStaticMarkup } from 'react-dom/server'
import { Route, Routes } from 'react-router-dom'
import { StaticRouter } from 'react-router-dom/server.js'
import heroImage from '@/assets/landing/hero.jpg'
import { LandingPage } from './pages/LandingPage'
import PublicLayout from '../shared/layouts/PublicLayout'

export { heroImage }

export function renderLanding() {
  return renderToStaticMarkup(
    <StaticRouter location="/">
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<LandingPage />} />
        </Route>
      </Routes>
    </StaticRouter>,
  )
}
