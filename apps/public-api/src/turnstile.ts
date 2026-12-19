export async function verifyTurnstile(secret: string | undefined, token: string | undefined, ip?: string | null) {
  if (!secret) return { ok: true, skipped: true }
  if (!token) return { ok: false, skipped: false }
  const body = new URLSearchParams({ secret, response: token })
  if (ip) body.set('remoteip', ip)
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body,
  })
  const json = (await res.json()) as { success?: boolean }
  return { ok: Boolean(json.success), skipped: false }
}
