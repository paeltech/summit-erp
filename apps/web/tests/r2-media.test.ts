import { describe, expect, it } from 'vitest'
import { approvedMediaForSnapshot } from '../server/domain/cms'

describe('CMS media snapshot gate', () => {
  it('includes only approved media URLs in the snapshot', () => {
    const media = approvedMediaForSnapshot([
      { id: 'm1', productId: 'p-red', r2Key: 'cms/p-red/ok.jpg', url: 'https://cdn.example/ok.jpg', alt: 'Approved', sortOrder: 1, approved: true },
      { id: 'm2', productId: 'p-red', r2Key: 'cms/p-red/hold.jpg', url: 'https://cdn.example/hold.jpg', alt: 'Hold', sortOrder: 0, approved: false },
    ])
    expect(media).toEqual([{ url: 'https://cdn.example/ok.jpg', alt: 'Approved', sortOrder: 1 }])
  })
})
