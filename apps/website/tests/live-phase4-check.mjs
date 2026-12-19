#!/usr/bin/env node
/** One live cross-check: website lists published Red Blend via public-api. No secrets printed. */

const API = process.env.NUXT_PUBLIC_API_BASE || 'http://127.0.0.1:8788'
const SITE = process.env.WEBSITE_BASE || 'http://127.0.0.1:3001'
const FORBIDDEN = /unitCost|physical|recipe|bom|DATABASE_URL|better-auth/i

async function read(url, init) {
  const res = await fetch(url, init)
  const text = await res.text()
  return { status: res.status, text, url }
}

try {
  const health = await read(`${API}/health`)
  const list = await read(`${API}/v1/products`, { headers: { origin: 'http://127.0.0.1:3001' } })
  const home = await read(`${SITE}/`)
  const detail = await read(`${SITE}/products/p-red`)
  const noir = await read(`${SITE}/products/p-noir`)
  const enquire = await fetch(`${API}/v1/enquiries`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://127.0.0.1:3001',
    },
    body: JSON.stringify({
      name: 'Phase Four',
      email: 'phase4@example.com',
      message: 'Live website enquiry check for Red Blend.',
    }),
  })
  const enquireBody = await enquire.json()
  const listJson = JSON.parse(list.text)
  const publishedIds = (listJson.products || []).map((row) => row.id)
  const result = {
    ok:
      health.status === 200 &&
      list.status === 200 &&
      publishedIds.includes('p-red') &&
      !publishedIds.includes('p-noir') &&
      home.status === 200 &&
      home.text.includes('wine-card') &&
      home.text.includes('p-red') &&
      home.text.includes('13.5') &&
      /Red Blend/i.test(home.text) &&
      /Tanzania/.test(home.text) &&
      /2024/.test(home.text) &&
      !/p-noir|Summit Noir/.test(home.text) &&
      detail.status === 200 &&
      /Red Blend/i.test(detail.text) &&
      detail.text.includes('13.5') &&
      enquire.status === 201 &&
      Boolean(enquireBody.id) &&
      !FORBIDDEN.test(home.text) &&
      !FORBIDDEN.test(detail.text) &&
      !FORBIDDEN.test(list.text),
    health: health.status,
    list: list.status,
    publishedIds,
    home: home.status,
    detail: detail.status,
    noir: noir.status,
    enquiry: enquire.status,
    enquiryId: Boolean(enquireBody.id),
    homeHasCard: home.text.includes('wine-card'),
    homeHasAbv: home.text.includes('13.5'),
    homeHasProduct: home.text.includes('p-red'),
  }
  console.log(JSON.stringify(result))
  if (!result.ok) process.exit(1)
} catch (error) {
  console.error(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }))
  process.exit(1)
}
