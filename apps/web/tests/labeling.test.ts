import { beforeEach, describe, expect, it } from 'vitest'
import { resetStore, useStore } from '../server/domain/store'
import {
  buildQrPayload,
  createDefaultLabelingConfig,
  generateSkuBarcode,
} from '../server/domain/labeling'

describe('product labeling', () => {
  beforeEach(() => {
    resetStore()
  })

  it('seeds barcodes on every product SKU', () => {
    const store = useStore()
    expect(store.config.labeling.barcodeEnabled).toBe(true)
    expect(store.products.every((p) => !!p.barcode)).toBe(true)
    expect(store.products.find((p) => p.id === 'p-red')?.barcode).toMatch(/^SUM-/)
    expect(store.products.find((p) => p.id === 'p-red')?.sku).toBe('SW-RED-750')
  })

  it('seeds distinct bottle/pack/pallet QR labels per finished lot sample', () => {
    const store = useStore()
    expect(store.unitLabels.length).toBeGreaterThanOrEqual(9)
    const forLot = store.unitLabels.filter((l) => l.lotId === 'FL-2610-01')
    expect(forLot.map((l) => l.unitType).sort()).toEqual(['bottle', 'pack', 'pallet'])
    expect(new Set(forLot.map((l) => l.qrPayload)).size).toBe(3)
    expect(forLot.every((l) => l.qrPayload.includes('SW-RED-750'))).toBe(true)
  })

  it('generates EAN-13 and UPC-A with check digits from prefix + SKU', () => {
    const eanCfg = { ...createDefaultLabelingConfig(), barcodeSymbology: 'EAN13' as const, barcodePrefix: '629' }
    const ean = generateSkuBarcode('SW-RED-750', eanCfg)
    expect(ean).toHaveLength(13)
    expect(ean.startsWith('629')).toBe(true)

    const upcCfg = { ...createDefaultLabelingConfig(), barcodeSymbology: 'UPCA' as const, barcodePrefix: '0' }
    const upc = generateSkuBarcode('SW-RED-750', upcCfg)
    expect(upc).toHaveLength(12)
  })

  it('builds QR payloads from the configured template', () => {
    const cfg = createDefaultLabelingConfig()
    const payload = buildQrPayload(cfg, {
      productId: 'p-red',
      sku: 'SW-RED-750',
      name: 'Red',
      unitType: 'bottle',
      uniqueId: 'FL-2610-01-BTL-0001',
      lotId: 'FL-2610-01',
      facilityId: 'fac-moshi',
    })
    expect(payload).toBe('SUMMIT|SW-RED-750|bottle|FL-2610-01-BTL-0001|FL-2610-01')
  })
})
