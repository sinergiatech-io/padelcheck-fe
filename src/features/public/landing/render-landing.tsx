import { renderToStaticMarkup } from 'react-dom/server'
import { Route, Routes } from 'react-router-dom'
import { StaticRouter } from 'react-router-dom/server.js'
import heroImage from '@/assets/landing/hero.jpg'
import { PricingContent } from '../pricing/pages/PricingPage'
import { LandingPage } from './pages/LandingPage'
import PublicLayout from '../shared/layouts/PublicLayout'
import { NotFoundPage, notFoundTitle } from '@/routes/NotFoundPage'
export { ROUTES } from '@/lib/constants'

export function renderNotFound() {
  return '<!doctype html>' + renderToStaticMarkup(
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>{notFoundTitle}</title>
      </head>
      <body style={{ margin: 0 }}><NotFoundPage /></body>
    </html>,
  )
}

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

export function renderPricing() {
  return renderToStaticMarkup(
    <StaticRouter location="/pricing">
      <PricingContent isAuthenticated={false} />
    </StaticRouter>,
  )
}
