export const siteOrigin = 'https://padelcheck.com.ar'
export const siteName = 'Padel Check'

export const marketingPages = {
  '/': {
    title: 'Software para organizar torneos de pádel | Padel Check',
    description: 'Organizá torneos de pádel en tu club. Gestioná inscripciones, generá zonas y cuadros, y compartí fixtures y resultados con tus jugadores.',
  },
  '/pricing': {
    title: 'Planes para clubes de pádel | Padel Check',
    description: 'Compará los planes de Padel Check para organizar torneos de pádel. Consultá los límites de cada plan y empezá con el plan gratuito.',
  },
} as const

export function getMarketingPage(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/' || path === '/pricing') {
    return { ...marketingPages[path], url: new URL(path, siteOrigin).href }
  }
}

const socialImage = new URL('/favicon.png', siteOrigin).href

export function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function pageHead(path: string) {
  const page = getMarketingPage(path)
  if (!page) return ''
  const title = escapeHtml(page.title)
  const description = escapeHtml(page.description)
  const website = path === '/'
    ? '\n<script data-marketing-seo type="application/ld+json">' + JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteName,
      alternateName: 'PadelCheck',
      url: page.url,
    }) + '</script>'
    : ''

  return '<title>' + title + '</title>\n' + [
    '<meta data-marketing-seo name="description" content="' + description + '">',
    '<link data-marketing-seo rel="canonical" href="' + page.url + '">',
    '<meta data-marketing-seo property="og:type" content="website">',
    '<meta data-marketing-seo property="og:site_name" content="' + siteName + '">',
    '<meta data-marketing-seo property="og:locale" content="es_AR">',
    '<meta data-marketing-seo property="og:url" content="' + page.url + '">',
    '<meta data-marketing-seo property="og:title" content="' + title + '">',
    '<meta data-marketing-seo property="og:description" content="' + description + '">',
    '<meta data-marketing-seo property="og:image" content="' + socialImage + '">',
    '<meta data-marketing-seo property="og:image:alt" content="Logo de Padel Check">',
    '<meta data-marketing-seo name="twitter:card" content="summary">',
  ].join('\n') + website
}
