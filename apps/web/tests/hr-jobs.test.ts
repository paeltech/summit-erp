import { beforeEach, describe, expect, it } from 'vitest'
import { createJob } from '../server/domain/hr'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('HR jobs', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  it('maps a job to defaultRoleId and dayCloseTemplateId', () => {
    const store = useStore()
    const job = createJob(store, {
      title: 'Bottling operator',
      defaultRoleId: 'operator',
      dayCloseTemplateId: 'DCT-PROD',
    })
    expect(job.defaultRoleId).toBe('operator')
    expect(job.dayCloseTemplateId).toBe('DCT-PROD')
    expect(store.hrJobs.some((row) => row.id === job.id)).toBe(true)
  })

  it('seeds jobs, an unlinked employee, and calendar vs shift boundaries', () => {
    const store = useStore()
    expect(store.hrJobs.length).toBeGreaterThanOrEqual(1)
    expect(store.hrJobs.every((job) => job.defaultRoleId && job.dayCloseTemplateId)).toBe(true)
    expect(store.employees.some((row) => row.attendanceOnly && !row.linkedUserId)).toBe(true)
    expect(store.employees.some((row) => row.dayBoundary?.kind === 'calendar')).toBe(true)
    expect(store.employees.some((row) => row.dayBoundary?.kind === 'shift')).toBe(true)
  })
})
