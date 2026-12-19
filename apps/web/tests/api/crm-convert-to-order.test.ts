import { beforeAll, describe, expect, it } from 'vitest'
import { apiFetch, apiFetchAs, ensureSignedIn, loadWebEnv, signIn } from './http'

const PUBLIC_API = process.env.PUBLIC_API_BASE || 'http://127.0.0.1:8788'

describe('CRM convert to order API', () => {
  let adminCookie = ''
  let salesCookie = ''
  let financeCookie = ''

  beforeAll(async () => {
    loadWebEnv()
    const admin = await signIn('admin@summit.local', 'summit123')
    expect(admin.cookie).toBeTruthy()
    adminCookie = admin.cookie
    const sales = await ensureSignedIn('sales@summit.local', 'summit123', 'Grace Lyimo')
    salesCookie = sales.cookie
    const finance = await ensureSignedIn('finance@summit.local', 'summit123', 'Hassan Omar')
    financeCookie = finance.cookie
  })

  async function createWonOpportunity() {
    const created = await apiFetchAs(salesCookie, '/api/crm/opportunities', {
      method: 'POST',
      body: JSON.stringify({
        accountId: 'ACC-002',
        name: `Phase 5 convert ${Date.now()}`,
        stage: 'Negotiation',
        amount: 2_000_000,
        probability: 80,
        expectedClose: '2026-12-20',
      }),
    })
    expect(created.status).toBe(200)
    const body = (await created.json()) as { opportunity: { id: string } }
    const won = await apiFetchAs(salesCookie, '/api/workflows/transition', {
      method: 'POST',
      body: JSON.stringify({
        machine: 'opportunity',
        id: body.opportunity.id,
        action: 'win',
      }),
    })
    expect(won.status).toBe(200)
    return body.opportunity.id
  }

  it('returns 403 without crm.write', async () => {
    const opportunityId = await createWonOpportunity()
    const res = await apiFetchAs(financeCookie, `/api/crm/opportunities/${opportunityId}/convert-to-order`, {
      method: 'POST',
      body: JSON.stringify({
        lines: [{ productId: 'p-red', cases: 2, unitPrice: 48000 }],
      }),
    })
    expect(res.status).toBe(403)
  })

  it('returns 400 with listed validation errors and creates no sales order', async () => {
    const opportunityId = await createWonOpportunity()
    const before = await apiFetchAs(adminCookie, '/api/crm')
    const beforeBody = (await before.json()) as { salesOrders: Array<{ id: string }> }
    const res = await apiFetchAs(salesCookie, `/api/crm/opportunities/${opportunityId}/convert-to-order`, {
      method: 'POST',
      body: JSON.stringify({ lines: [] }),
    })
    expect(res.status).toBe(400)
    const body = (await res.json()) as { statusMessage?: string; data?: { errors?: string[] }; errors?: string[] }
    const listed = `${body.statusMessage || ''} ${(body.errors || body.data?.errors || []).join(' ')}`
    expect(listed).toMatch(/product line|qty|account|won|credit|active/i)
    const after = await apiFetchAs(adminCookie, '/api/crm')
    const afterBody = (await after.json()) as { salesOrders: Array<{ id: string }> }
    expect(afterBody.salesOrders.map((row) => row.id).sort()).toEqual(
      beforeBody.salesOrders.map((row) => row.id).sort(),
    )
  })

  it('returns 200 and creates a sales order; a second convert returns 409', async () => {
    const opportunityId = await createWonOpportunity()
    const first = await apiFetchAs(salesCookie, `/api/crm/opportunities/${opportunityId}/convert-to-order`, {
      method: 'POST',
      body: JSON.stringify({
        lines: [{ productId: 'p-red', cases: 2, unitPrice: 48000 }],
      }),
    })
    expect(first.status).toBe(200)
    const created = (await first.json()) as { salesOrder?: { id: string; opportunityId?: string } }
    expect(created.salesOrder?.id).toBeTruthy()
    expect(created.salesOrder?.opportunityId).toBe(opportunityId)

    const second = await apiFetchAs(salesCookie, `/api/crm/opportunities/${opportunityId}/convert-to-order`, {
      method: 'POST',
      body: JSON.stringify({
        lines: [{ productId: 'p-red', cases: 2, unitPrice: 48000 }],
      }),
    })
    expect(second.status).toBe(409)

    const crm = await apiFetchAs(adminCookie, '/api/crm')
    const crmBody = (await crm.json()) as { salesOrders: Array<{ id: string; opportunityId?: string }> }
    expect(crmBody.salesOrders.some((row) => row.id === created.salesOrder?.id)).toBe(true)
  })

  it('leaves the sales order count unchanged when an opportunity is marked Won', async () => {
    const created = await apiFetchAs(salesCookie, '/api/crm/opportunities', {
      method: 'POST',
      body: JSON.stringify({
        accountId: 'ACC-004',
        name: `Phase 5 win only ${Date.now()}`,
        stage: 'Proposal',
        amount: 1_500_000,
        probability: 40,
        expectedClose: '2026-12-21',
      }),
    })
    expect(created.status).toBe(200)
    const body = (await created.json()) as { opportunity: { id: string } }

    const before = await apiFetchAs(adminCookie, '/api/crm')
    const beforeCount = ((await before.json()) as { salesOrders: unknown[] }).salesOrders.length

    const won = await apiFetchAs(salesCookie, '/api/workflows/transition', {
      method: 'POST',
      body: JSON.stringify({
        machine: 'opportunity',
        id: body.opportunity.id,
        action: 'win',
      }),
    })
    expect(won.status).toBe(200)

    const after = await apiFetchAs(adminCookie, '/api/crm')
    const afterCount = ((await after.json()) as { salesOrders: unknown[] }).salesOrders.length
    expect(afterCount).toBe(beforeCount)
  })

  it('maps a public-api enquiry onto an admin CRM lead and keeps accounts private', async () => {
    const email = `phase5-${Date.now()}@example.com`
    const enquiry = await fetch(`${PUBLIC_API}/v1/enquiries`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://127.0.0.1:3001',
      },
      body: JSON.stringify({
        name: 'Phase Five Buyer',
        email,
        company: 'Phase Five Hotels',
        message: 'Need Red Blend cases for the new season.',
      }),
    })
    expect(enquiry.status).toBe(201)

    const crm = await apiFetchAs(adminCookie, `/api/crm?q=${encodeURIComponent(email)}`)
    expect(crm.status).toBe(200)
    const crmBody = (await crm.json()) as { leads: Array<{ email: string; source: string }> }
    const lead = crmBody.leads.find((row) => row.email === email)
    expect(lead).toBeTruthy()
    expect(lead?.source).toBe('website')

    const publicAccounts = await fetch(`${PUBLIC_API}/v1/accounts`)
    expect(publicAccounts.status).toBe(404)
    const publicCrm = await fetch(`${PUBLIC_API}/api/crm`)
    expect(publicCrm.status).toBe(404)
    const unauthenticatedAccounts = await apiFetch('/api/crm/accounts/ACC-001')
    expect([401, 403, 302, 303]).toContain(unauthenticatedAccounts.status)
  })
})
