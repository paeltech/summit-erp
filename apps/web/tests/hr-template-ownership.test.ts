import { beforeEach, describe, expect, it } from 'vitest'
import { createDayCloseTemplate, updateDayCloseTemplate } from '../server/domain/hr'
import { clearStoreCache, resetStore, useStore } from '../server/domain/store'

describe('day-close template ownership', () => {
  beforeEach(() => {
    clearStoreCache()
    resetStore()
  })

  it('lets HR and ops admin write templates and denies sales and cms_editor', () => {
    const store = useStore()
    const hr = store.users.find((user) => user.role === 'hr')!
    const ops = store.users.find((user) => user.role === 'production_manager')!
    const sales = store.users.find((user) => user.role === 'sales')!
    const cms = store.users.find((user) => user.role === 'cms_editor')!

    const created = createDayCloseTemplate(store, hr, {
      name: 'Warehouse close',
      department: 'Warehouse',
      lines: [{ key: 'picks', label: 'Open picks' }],
    })
    expect(created.id).toBeTruthy()

    const updated = updateDayCloseTemplate(store, ops, created.id, { name: 'Warehouse close v2' })
    expect(updated.name).toBe('Warehouse close v2')

    expect(() =>
      createDayCloseTemplate(store, sales, {
        name: 'Sales cannot own this',
        department: 'Sales',
        lines: [],
      }),
    ).toThrow(/permission|denied|forbidden/i)
    expect(() =>
      updateDayCloseTemplate(store, cms, created.id, { name: 'CMS rewrite' }),
    ).toThrow(/permission|denied|forbidden/i)
  })
})
