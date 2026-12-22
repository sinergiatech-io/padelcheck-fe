import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const source = await readFile(new URL('../src/scenarios.ts', import.meta.url), 'utf8')
const SCENARIOS = [...source.matchAll(/id: '([^']+)'[\s\S]*?screenshot: '([^']+)'/g)].map((match) => ({
  id: match[1],
  screenshot: match[2],
}))

const root = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.resolve(root, '../screens')
const base = process.env.PROTO_URL ?? 'http://localhost:5174'

function chromeShot(url, file) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      'google-chrome',
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--hide-scrollbars',
        '--window-size=402,874',
        '--virtual-time-budget=4000',
        `--screenshot=${file}`,
        url,
      ],
      { stdio: 'ignore' },
    )
    const started = Date.now()
    const timer = setInterval(() => {
      const done = Date.now() - started > 4500
      if (done) {
        clearInterval(timer)
        child.kill('SIGKILL')
        resolve()
      }
    }, 300)
    child.on('exit', () => {
      clearInterval(timer)
      resolve()
    })
    child.on('error', reject)
  })
}

await mkdir(outDir, { recursive: true })
const manifest = []
for (const scenario of SCENARIOS) {
  const file = path.join(outDir, `${scenario.screenshot}.png`)
  const url = `${base}/?escenario=${encodeURIComponent(scenario.id)}&embed=1`
  await chromeShot(url, file)
  manifest.push({ id: scenario.id, file: `screens/${scenario.screenshot}.png` })
  console.log('captured', scenario.screenshot)
}
await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
