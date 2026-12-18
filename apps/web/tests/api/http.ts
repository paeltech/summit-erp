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

function cookieHeader(res: Response) {
  const cookies =
    typeof res.headers.getSetCookie === 'function'
      ? res.headers.getSetCookie()
      : [res.headers.get('set-cookie') || '']
  return cookies
    .map((entry) => entry.split(';')[0]?.trim())
    .filter(Boolean)
    .join('; ')
}

export async function signIn(
  email: string,
  password: string,
  base = adminBaseUrl(),
): Promise<{ status: number; cookie: string }> {
  const res = await fetch(new URL('/api/auth/sign-in/email', base), {
    method: 'POST',
    redirect: 'manual',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      origin: base,
    },
    body: JSON.stringify({ email, password }),
  })
  return { status: res.status, cookie: cookieHeader(res) }
}

/** Layerbase Better Auth currently seeds admin only. Create the ERP user if sign-in fails. */
export async function ensureSignedIn(
  email: string,
  password: string,
  name: string,
  base = adminBaseUrl(),
): Promise<{ status: number; cookie: string }> {
  const existing = await signIn(email, password, base)
  if (existing.cookie) return existing
  await fetch(new URL('/api/auth/sign-up/email', base), {
    method: 'POST',
    redirect: 'manual',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      origin: base,
    },
    body: JSON.stringify({ email, password, name }),
  })
  return signIn(email, password, base)
}

export async function apiFetchAs(
  cookie: string,
  path: string,
  init: RequestInit = {},
  base = adminBaseUrl(),
) {
  return apiFetch(
    path,
    {
      ...init,
      headers: {
        cookie,
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...(init.headers || {}),
      },
    },
    base,
  )
}
