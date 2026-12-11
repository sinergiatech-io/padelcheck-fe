import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build, type Plugin, type ResolvedConfig } from 'vite'
import { getMarketingPage, marketingPages, siteName, siteOrigin } from './src/lib/marketing-seo'

const socialImage = new URL('/favicon.png', siteOrigin).href

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function pageHead(path: keyof typeof marketingPages) {
  const page = getMarketingPage(path)!
  const title = escapeHtml(page.title)
  const description = escapeHtml(page.description)
  const website = path === '/'
    ? '\n<script type="application/ld+json">' + JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteName,
      alternateName: 'PadelCheck',
      url: page.url,
    }) + '</script>'
    : ''

  return '<title>' + title + '</title>\n' + [
    '<meta name="description" content="' + description + '">',
    '<link rel="canonical" href="' + page.url + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="' + siteName + '">',
    '<meta property="og:locale" content="es_AR">',
    '<meta property="og:url" content="' + page.url + '">',
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:description" content="' + description + '">',
    '<meta property="og:image" content="' + socialImage + '">',
    '<meta property="og:image:alt" content="Logo de Padel Check">',
    '<meta name="twitter:card" content="summary">',
  ].join('\n') + website
}

async function renderLanding(root: string, mode: string, alias: Record<string, string>) {
  const directory = await mkdtemp(resolve(root, '.landing-render-'))
  try {
    await build({
      configFile: false,
      root,
      mode,
      resolve: { alias },
      build: {
        ssr: resolve(root, 'src/features/public/landing/render-landing.tsx'),
        outDir: directory,
        copyPublicDir: false,
        rollupOptions: {
          output: { entryFileNames: 'landing.mjs' },
        },
      },
    })
    const serverEntry: typeof import('./src/features/public/landing/render-landing') =
      await import(pathToFileURL(resolve(directory, 'landing.mjs')).href)
    return { markup: serverEntry.renderLanding(), heroImage: serverEntry.heroImage }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

export function marketingSeo(production: boolean): Plugin {
  let config: ResolvedConfig
  return {
    name: 'marketing-seo',
    apply: 'build',
    configResolved(resolved) {
      config = resolved
    },
    async closeBundle() {
      const { root, mode, resolve: { alias } } = config
      const outDir = resolve(root, config.build.outDir)
      const renderAliases = Object.fromEntries(alias.filter(item => typeof item.find === 'string')
        .map(item => [item.find, item.replacement]))
      const headersPath = resolve(outDir, '_headers')
      const headers = await readFile(headersPath, 'utf8')
      if (!production) {
        await writeFile(headersPath, headers + '\n/*\n  X-Robots-Tag: noindex\n')
        await writeFile(resolve(outDir, 'robots.txt'), 'User-agent: *\nDisallow:\n')
        return
      }

      const html = await readFile(resolve(outDir, 'index.html'), 'utf8')
      const { markup, heroImage } = await renderLanding(root, mode, renderAliases)
      const heroPreload = '<link rel="preload" as="image" href="' + escapeHtml(heroImage) + '" fetchpriority="high">'
      const home = html.replace(/<title>[^<]*<\/title>/, () => pageHead('/') + '\n' + heroPreload)
        .replace('<div id="root"></div>', () => '<div id="root">' + markup + '</div>')
        .replace(/<noscript>[\s\S]*?<\/noscript>/, '')
      const pricing = html.replace(/<title>[^<]*<\/title>/, () => pageHead('/pricing'))

      const urls = Object.keys(marketingPages).map(path => '  <url><loc>' + new URL(path, siteOrigin).href + '</loc></url>')
      await Promise.all([
        writeFile(resolve(outDir, '_landing.html'), home),
        writeFile(resolve(outDir, 'pricing.html'), pricing),
        writeFile(resolve(outDir, '_redirects'), '/ /_landing 200\n/_landing / 301\n/_landing.html / 301\n/pricing/ /pricing 301\n'),
        writeFile(resolve(outDir, 'robots.txt'), 'User-agent: *\nDisallow:\n\nSitemap: ' + siteOrigin + '/sitemap.xml\n'),
        writeFile(resolve(outDir, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n'),
        writeFile(headersPath, headers + '\nhttps://:project.pages.dev/*\n  X-Robots-Tag: noindex\nhttps://:preview.:project.pages.dev/*\n  X-Robots-Tag: noindex\n'),
      ])
    },
  }
}
