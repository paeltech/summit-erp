import { spawn, type ChildProcess } from 'node:child_process'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const BASE = process.env.PUBLIC_API_BASE || 'http://127.0.0.1:8788'

let child: ChildProcess | undefined

async function isUp() {
  try {
    const res = await fetch(`${BASE}/health`)
    return res.ok
  } catch {
    return false
  }
}

export default async function setupPublicApi() {
  process.env.PUBLIC_API_BASE = BASE
  if (await isUp()) return

  child = spawn('pnpm', ['exec', 'wrangler', 'dev', '--port', '8788', '--ip', '127.0.0.1'], {
    cwd: ROOT,
    env: process.env,
    stdio: 'inherit',
  })

  const start = Date.now()
  while (Date.now() - start < 60_000) {
    if (await isUp()) {
      return async () => {
        child?.kill('SIGTERM')
      }
    }
    await new Promise((r) => setTimeout(r, 400))
  }
  child?.kill('SIGTERM')
  throw new Error('public-api did not become ready on :8788')
}
