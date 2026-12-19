#!/usr/bin/env node
/** One Layerbase durability check: intake, lead, converted order. No secrets printed. */

const ADMIN = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000'
const PUBLIC_API = process.env.PUBLIC_API_BASE || 'http://127.0.0.1:8788'

function cookieHeader(res) {
  const cookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [res.headers.get('set-cookie') || '']
  return cookies
    .map((entry) => entry.split(';')[0]?.trim())
    .filter(Boolean)
    .join('; ')
}

async function signIn() {
  const res = await fetch(new URL('/api/auth/sign-in/email', ADMIN), {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ADMIN, accept: 'application/json' },
    body: JSON.stringify({ email: 'admin@summit.local', password: 'summit123' }),
  })
  return { status: res.status, cookie: cookieHeader(res) }
}

async function adminFetch(cookie, path, init = {}) {
  return fetch(new URL(path, ADMIN), {
    ...init,
    headers: {
      accept: 'application/json',
      cookie,
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  })
}

try {
  const email = `phase5-live-${Date.now()}@example.com`
  const enquiry = await fetch(`${PUBLIC_API}/v1/enquiries`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:3001' },
    body: JSON.stringify({
      name: 'Phase Five Live',
      email,
      company: 'Live Hotels',
      message: 'Durability check for website enquiry.',
    }),
  })
  const enquiryBody = await enquiry.json()

  const session = await signIn()
  const crm1 = await adminFetch(session.cookie, `/api/crm?q=${encodeURIComponent(email)}`)
  const crm1Body = await crm1.json()
  const lead = (crm1Body.leads || []).find((row) => row.email === email)

  const created = await adminFetch(session.cookie, '/api/crm/opportunities', {
    method: 'POST',
    body: JSON.stringify({
      accountId: 'ACC-002',
      name: `Phase 5 live ${Date.now()}`,
      stage: 'Negotiation',
      amount: 2000000,
      probability: 70,
      expectedClose: '2026-12-22',
    }),
  })
  const createdBody = await created.json()
  const opportunityId = createdBody.opportunity?.id

  const beforeWin = await adminFetch(session.cookie, '/api/crm')
  const beforeWinBody = await beforeWin.json()
  const beforeCount = (beforeWinBody.salesOrders || []).length

  const won = await adminFetch(session.cookie, '/api/workflows/transition', {
    method: 'POST',
    body: JSON.stringify({ machine: 'opportunity', id: opportunityId, action: 'win' }),
  })
  const afterWin = await adminFetch(session.cookie, '/api/crm')
  const afterWinBody = await afterWin.json()

  const converted = await adminFetch(session.cookie, `/api/crm/opportunities/${opportunityId}/convert-to-order`, {
    method: 'POST',
    body: JSON.stringify({ lines: [{ productId: 'p-red', cases: 2, unitPrice: 48000 }] }),
  })
  const convertedBody = await converted.json()
  const salesOrderId = convertedBody.salesOrder?.id

  const publicAccounts = await fetch(`${PUBLIC_API}/v1/accounts`)

  const result = {
    ok:
      enquiry.status === 201 &&
      Boolean(enquiryBody.id) &&
      session.status === 200 &&
      Boolean(session.cookie) &&
      crm1.status === 200 &&
      Boolean(lead) &&
      lead?.source === 'website' &&
      created.status === 200 &&
      Boolean(opportunityId) &&
      won.status === 200 &&
      (afterWinBody.salesOrders || []).length === beforeCount &&
      converted.status === 200 &&
      Boolean(salesOrderId) &&
      convertedBody.salesOrder?.opportunityId === opportunityId &&
      publicAccounts.status === 404,
    enquiry: enquiry.status,
    enquiryId: enquiryBody.id || null,
    leadFound: Boolean(lead),
    leadSource: lead?.source || null,
    opportunityId: opportunityId || null,
    win: won.status,
    salesOrderCountUnchangedOnWin: (afterWinBody.salesOrders || []).length === beforeCount,
    convert: converted.status,
    salesOrderId: salesOrderId || null,
    publicAccounts: publicAccounts.status,
    email,
  }
  console.log(JSON.stringify(result))
  if (!result.ok) process.exit(1)
} catch (error) {
  console.error(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }))
  process.exit(1)
}
