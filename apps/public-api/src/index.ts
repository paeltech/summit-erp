import { enquiryDtoSchema } from '@summit/contracts'
import { corsHeadersForOrigin, isAllowedPublicOrigin } from './cors'
import {
  getPublishedSnapshot,
  insertEnquiry,
  listPublishedSnapshots,
  withPublicDb,
  type PublicEnv,
} from './db'
import { consumeEnquiryRateLimit, enquiryRateLimitKey } from './rate-limit'
import { serializePublishedSnapshot } from './serialize'
import { verifyTurnstile } from './turnstile'

function json(data: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...corsHeadersForOrigin(origin),
    },
  })
}

function publicDbUrl(env: PublicEnv) {
  return env.PUBLIC_DATABASE_URL || ''
}

function mediaBase(env: PublicEnv) {
  return env.PUBLIC_MEDIA_BASE || 'https://www.summitwine.com'
}

function rateLimit(env: PublicEnv) {
  const parsed = Number(env.ENQUIRY_RATE_LIMIT || 5)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 5
}

function isProduction(env: PublicEnv) {
  return env.ENVIRONMENT === 'production'
}

export default {
  async fetch(request: Request, env: PublicEnv): Promise<Response> {
    const url = new URL(request.url)
    const origin = request.headers.get('origin')

    if (request.method === 'OPTIONS') {
      if (!isAllowedPublicOrigin(origin)) {
        return new Response(null, { status: 403 })
      }
      return new Response(null, { status: 204, headers: corsHeadersForOrigin(origin) })
    }

    if (request.method === 'GET' && url.pathname === '/health') {
      return Response.json({ ok: true })
    }

    if (request.method === 'GET' && url.pathname === '/v1/products') {
      const dbUrl = publicDbUrl(env)
      if (!dbUrl) return json({ error: 'Service unavailable' }, 503, origin)
      try {
        const snapshots = await withPublicDb(dbUrl, (sql) => listPublishedSnapshots(sql))
        const products = []
        for (const snapshot of snapshots) {
          try {
            products.push(serializePublishedSnapshot(snapshot, mediaBase(env)))
          } catch {
            // Skip malformed snapshots rather than leaking internal payload fields.
          }
        }
        return json({ products }, 200, origin)
      } catch {
        return json({ error: 'Service unavailable' }, 503, origin)
      }
    }

    const detail = url.pathname.match(/^\/v1\/products\/([^/]+)$/)
    if (request.method === 'GET' && detail) {
      const dbUrl = publicDbUrl(env)
      if (!dbUrl) return json({ error: 'Service unavailable' }, 503, origin)
      const productId = decodeURIComponent(detail[1] || '')
      try {
        const snapshot = await withPublicDb(dbUrl, (sql) => getPublishedSnapshot(sql, productId))
        if (!snapshot) return json({ error: 'Not found' }, 404, origin)
        return json(serializePublishedSnapshot(snapshot, mediaBase(env)), 200, origin)
      } catch {
        return json({ error: 'Not found' }, 404, origin)
      }
    }

    if (request.method === 'POST' && url.pathname === '/v1/enquiries') {
      const limited = consumeEnquiryRateLimit(enquiryRateLimitKey(request), rateLimit(env))
      if (!limited.allowed) {
        return json({ error: 'Too many requests' }, 429, origin)
      }

      let body: unknown
      try {
        body = await request.json()
      } catch {
        return json({ error: 'Invalid enquiry' }, 400, origin)
      }

      const parsed = enquiryDtoSchema.safeParse(body)
      if (!parsed.success) return json({ error: 'Invalid enquiry' }, 400, origin)

      const bypass = env.TURNSTILE_BYPASS === 'true' && !isProduction(env)
      const token = request.headers.get('cf-turnstile-response') || undefined
      const turnstile = bypass
        ? { ok: true }
        : await verifyTurnstile(env.TURNSTILE_SECRET_KEY, token, enquiryRateLimitKey(request))
      if (!turnstile.ok) return json({ error: 'Verification failed' }, 403, origin)

      const dbUrl = publicDbUrl(env)
      if (!dbUrl) return json({ error: 'Service unavailable' }, 503, origin)

      const id = crypto.randomUUID()
      try {
        await withPublicDb(dbUrl, (sql) =>
          insertEnquiry(sql, {
            id,
            payload: parsed.data,
          }),
        )
      } catch {
        return json({ error: 'Service unavailable' }, 503, origin)
      }
      return json({ id }, 201, origin)
    }

    return json({ error: 'Not found' }, 404, origin)
  },
}
