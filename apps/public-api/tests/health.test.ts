import { describe, expect, it } from 'vitest'

const BASE = process.env.PUBLIC_API_BASE || 'http://127.0.0.1:8788'

describe('public-api scaffold health', () => {
  it('GET /health returns { ok: true } and no DB topology', async () => {
    const res = await fetch(`${BASE}/health`)
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(body).toEqual({ ok: true })
    const serialized = JSON.stringify(body)
    expect(serialized).not.toMatch(/database|dbUser|DATABASE_URL|layerbase|postgres|summiterp/i)
    expect(body).not.toHaveProperty('db')
    expect(body).not.toHaveProperty('dbUser')
    expect(body).not.toHaveProperty('mode')
  })
})
