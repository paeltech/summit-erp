type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

export function enquiryRateLimitKey(request: Request) {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'local'
  )
}

export function consumeEnquiryRateLimit(key: string, limit = 5, windowMs = 60_000) {
  const now = Date.now()
  const current = buckets.get(key)
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, remaining: limit - 1 }
  }
  if (current.count >= limit) {
    return { allowed: false, remaining: 0 }
  }
  current.count += 1
  return { allowed: true, remaining: limit - current.count }
}

export function resetEnquiryRateLimit() {
  buckets.clear()
}
