import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetch, loadWebEnv } from './http'

describe('GET /api/health/db', () => {
  beforeAll(() => {
    loadWebEnv()
  })

  it('returns mode layerbase when DEMO_MODE=false', async () => {
    expect(process.env.DEMO_MODE).toBe('false')
    expect(process.env.DATABASE_URL).toBeTruthy()

    const res = await apiFetch('/api/health/db')
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok?: boolean; mode?: string }
    expect(body.ok).toBe(true)
    expect(body.mode).toBe('layerbase')
  })
})
