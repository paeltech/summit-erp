import { beforeEach, describe, expect, it } from 'vitest'
import { applyEnquiryIntakeRows, mapWebsiteEnquiryToLead } from '../server/domain/enquiry-intake'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('website enquiry intake', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  it('maps a website enquiry payload to a Lead with source website', () => {
    const lead = mapWebsiteEnquiryToLead({
      id: 'enq-website-1',
      source: 'website',
      payload: {
        name: 'Asha Mrema',
        email: 'asha@example.com',
        company: 'Mrema Hotels',
        message: 'Wholesale availability for Red Blend',
      },
    })

    expect(lead.source).toBe('website')
    expect(lead.name).toBe('Asha Mrema')
    expect(lead.email).toBe('asha@example.com')
    expect(lead.company).toBe('Mrema Hotels')
    expect(lead.status).toBe('New')
    expect(lead.id).toMatch(/^LD-/)

    const store = useStore()
    applyEnquiryIntakeRows(store, [
      {
        id: 'enq-website-1',
        source: 'website',
        payload: {
          name: 'Asha Mrema',
          email: 'asha@example.com',
          company: 'Mrema Hotels',
          message: 'Wholesale availability for Red Blend',
        },
      },
    ])
    expect(store.leads.some((row) => row.email === 'asha@example.com' && row.source === 'website')).toBe(true)
  })

  it('rejects an invalid email and does not create a lead', () => {
    const store = useStore()
    const before = store.leads.length

    expect(() =>
      mapWebsiteEnquiryToLead({
        id: 'enq-bad',
        source: 'website',
        payload: { name: 'Bad Email', email: 'not-an-email', message: 'Hello' },
      }),
    ).toThrow(/email/i)

    applyEnquiryIntakeRows(store, [
      {
        id: 'enq-bad',
        source: 'website',
        payload: { name: 'Bad Email', email: 'not-an-email', message: 'Hello' },
      },
    ])
    expect(store.leads).toHaveLength(before)
    expect(store.leads.some((row) => row.email === 'not-an-email')).toBe(false)
  })
})
