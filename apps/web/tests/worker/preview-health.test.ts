import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetch, loadWebEnv, workerBaseUrl } from '../api/http'

describe('Worker preview Layerbase health', () => {
  beforeAll(() => {
    loadWebEnv()
  })

  it('GET /api/health/db on pnpm preview still returns Layerbase mode', async () => {
    expect(process.env.DEMO_MODE).toBe('false')
    const res = await apiFetch('/api/health/db', {}, workerBaseUrl())
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok?: boolean; mode?: string }
    expect(body.ok).toBe(true)
    expect(body.mode).toBe('layerbase')
  })
})
