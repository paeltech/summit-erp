export const PUBLIC_WEBSITE_ORIGIN = 'https://www.summitwine.com'
export const LOCAL_TEST_ORIGINS = ['http://127.0.0.1:3001', 'http://localhost:3001'] as const

const ALLOWED = new Set<string>([PUBLIC_WEBSITE_ORIGIN, ...LOCAL_TEST_ORIGINS])

export function isAllowedPublicOrigin(origin: string | null | undefined) {
  return Boolean(origin && ALLOWED.has(origin))
}

export function corsHeadersForOrigin(origin: string | null | undefined): Record<string, string> {
  if (!isAllowedPublicOrigin(origin) || !origin) return {}
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type,cf-turnstile-response',
    'access-control-max-age': '86400',
    vary: 'Origin',
  }
}
