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
