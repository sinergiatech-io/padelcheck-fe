const fs = require('node:fs'), os = require('node:os'), path = require('node:path')
const { spawnSync } = require('node:child_process')
const esbuild = require('esbuild')

// KAN-270: transfer payment model (club) and owner backoffice helpers are plain TypeScript; bundle them and run node:test.
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'padelcheck-transfer-'))
try {
  const src = path.join(__dirname, '../src/features').replace(/\\/g, '/')
  esbuild.buildSync({
    stdin: { contents: `export * from '${src}/billing-transfer/transfer-model'; export * from '${src}/owner/owner-model'`, resolveDir: __dirname, loader: 'ts' },
    bundle: true, format: 'cjs', platform: 'node', target: 'node20', outfile: path.join(directory, 'transfer.cjs'),
  })
  const result = spawnSync(process.execPath, ['--test', path.join(__dirname, '../tests/transfer.test.cjs')], {
    stdio: 'inherit', env: { ...process.env, TRANSFER_BUNDLE: path.join(directory, 'transfer.cjs') },
  })
  process.exitCode = result.status ?? 1
} finally { fs.rmSync(directory, { recursive: true, force: true }) }
