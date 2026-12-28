import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build, type Plugin, type ResolvedConfig } from 'vite'
import { escapeHtml, marketingPages, pageHead, siteOrigin } from './src/lib/marketing-seo'
import { pagesRewrites } from './pages-routes'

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
    return { pricingMarkup: serverEntry.renderPricing(), markup: serverEntry.renderLanding(), heroImage: serverEntry.heroImage,
      notFound: serverEntry.renderNotFound(), routes: serverEntry.ROUTES }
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
      const { pricingMarkup, markup, heroImage, notFound, routes } = await renderLanding(root, mode, renderAliases)
      const source = await readFile(resolve(root, 'src/routes/index.tsx'), 'utf8')
      const rewrites = pagesRewrites(source, routes, production)
      const html = await readFile(resolve(outDir, 'index.html'), 'utf8')
      // Rewriting to index.html triggers Pages' clean URL redirect to /.
      await writeFile(resolve(outDir, '_app.html'), html)
      await writeFile(resolve(outDir, '404.html'), notFound)
      if (!production) {
        await writeFile(resolve(outDir, '_redirects'), rewrites)
        await writeFile(headersPath, headers + '\n/*\n  X-Robots-Tag: noindex\n')
        await writeFile(resolve(outDir, 'robots.txt'), 'User-agent: *\nDisallow:\n')
        return
      }

      const heroPreload = '<link rel="preload" as="image" href="' + escapeHtml(heroImage) + '" fetchpriority="high">'
      const home = html.replace(/<title>[^<]*<\/title>/, () => pageHead('/') + '\n' + heroPreload)
        .replace('<div id="root"></div>', () => '<div id="root">' + markup + '</div>')
        .replace(/<noscript>[\s\S]*?<\/noscript>/, '')
      const pricing = html.replace(/<title>[^<]*<\/title>/, () => pageHead('/pricing'))
        .replace('<div id="root"></div>', () => '<div id="root">' + pricingMarkup + '</div>')

      const urls = Object.keys(marketingPages).map(path => '  <url><loc>' + new URL(path, siteOrigin).href + '</loc></url>')
      await Promise.all([
        writeFile(resolve(outDir, '_landing.html'), home),
        writeFile(resolve(outDir, 'pricing.html'), pricing),
        writeFile(resolve(outDir, '_redirects'), '/ /_landing 200\n/_landing / 301\n/_landing.html / 301\n/pricing/ /pricing 301\n' + rewrites),
        writeFile(resolve(outDir, 'robots.txt'), 'User-agent: *\nDisallow:\n\nSitemap: ' + siteOrigin + '/sitemap.xml\n'),
        writeFile(resolve(outDir, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n'),
        writeFile(headersPath, headers + '\nhttps://:project.pages.dev/*\n  X-Robots-Tag: noindex\nhttps://:preview.:project.pages.dev/*\n  X-Robots-Tag: noindex\n'),
      ])
    },
  }
}
