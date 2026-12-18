import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { setup } from '@nuxt/test-utils/e2e'

const ROOT = resolve(import.meta.dirname, '../..')
const BASE = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000'

let child: ChildProcess | undefined

function loadEnv() {
  const envPath = resolve(ROOT, '.env')
  if (!existsSync(envPath)) return
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq < 1) continue
    const key = trimmed.slice(0, eq)
    const value = trimmed.slice(eq + 1)
    if (process.env[key] === undefined) process.env[key] = value
  }
}

async function isUp() {
  try {
    const res = await fetch(`${BASE}/api/session`)
    return res.ok || res.status === 401
  } catch {
    return false
  }
}

async function waitForServer(timeoutMs: number) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (await isUp()) return
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`Admin server did not become ready at ${BASE}`)
}

export default async function setupAdminServer() {
  loadEnv()
  process.env.DEMO_MODE = process.env.DEMO_MODE || 'false'
  process.env.TEST_BASE_URL = BASE

  // Keep @nuxt/test-utils wired for later component/e2e projects.
  void setup

  if (await isUp()) return

  child = spawn('pnpm', ['dev', '--port', '3000', '--host', '127.0.0.1'], {
    cwd: ROOT,
    env: { ...process.env, DEMO_MODE: process.env.DEMO_MODE || 'false' },
    stdio: 'inherit',
  })

  await waitForServer(300_000)

  return async () => {
    if (child?.pid) {
      child.kill('SIGTERM')
    }
  }
}
