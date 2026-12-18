import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export function loadWebEnv() {
  const envPath = resolve(import.meta.dirname, '../../.env')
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

export function adminBaseUrl() {
  return process.env.TEST_BASE_URL || 'http://127.0.0.1:3000'
}

export function workerBaseUrl() {
  return process.env.WORKER_BASE_URL || 'http://127.0.0.1:8787'
}

export async function apiFetch(path: string, init: RequestInit = {}, base = adminBaseUrl()) {
  const url = new URL(path, base)
  return fetch(url, {
    redirect: 'manual',
    ...init,
    headers: {
      accept: 'application/json',
      ...(init.headers || {}),
    },
  })
}
