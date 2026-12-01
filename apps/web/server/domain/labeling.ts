import type {
  LabelingConfig,
  LabelUnitType,
  Product,
  UnitLabel,
} from './types'

export { BARCODE_SYMBOLOGIES, QR_PAYLOAD_FIELD_OPTIONS } from '../../lib/labeling-options'

export function createDefaultLabelingConfig(): LabelingConfig {
  return {
    barcodeEnabled: true,
    barcodeSymbology: 'CODE128',
    barcodePrefix: 'SUM',
    skuLevelEnabled: true,
    bottleQrEnabled: true,
    packQrEnabled: true,
    palletQrEnabled: true,
    qrPayloadFields: ['sku', 'unitType', 'uniqueId', 'lotId', 'productId'],
    qrPayloadTemplate: 'SUMMIT|{sku}|{unitType}|{uniqueId}|{lotId}',
    skuLabelTemplate: '{name} · {sku} · {barcode}',
    unitLabelTemplate: '{name} · {unitType} · {uniqueId}',
  }
}

function hashDigits(input: string, length: number): string {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const abs = Math.abs(h >>> 0).toString()
  return abs.padStart(length, '0').slice(-length)
}

function ean13CheckDigit(twelve: string): string {
  let sum = 0
  for (let i = 0; i < 12; i++) {
    const n = Number(twelve[i])
    sum += i % 2 === 0 ? n : n * 3
  }
  return String((10 - (sum % 10)) % 10)
}

function upcaCheckDigit(eleven: string): string {
  let sum = 0
  for (let i = 0; i < 11; i++) {
    const n = Number(eleven[i])
    sum += i % 2 === 0 ? n * 3 : n
  }
  return String((10 - (sum % 10)) % 10)
}

/** Generate a deterministic SKU barcode from config + SKU. */
export function generateSkuBarcode(sku: string, config: LabelingConfig): string {
  const prefix = (config.barcodePrefix || '').replace(/[^0-9A-Za-z]/g, '')
  if (config.barcodeSymbology === 'CODE128') {
    const body = sku.replace(/[^0-9A-Za-z\-_.]/g, '').toUpperCase()
    return prefix ? `${prefix}-${body}` : body
  }
  if (config.barcodeSymbology === 'EAN13') {
    const numericPrefix = (prefix.replace(/\D/g, '') || '629').slice(0, 3).padStart(3, '0')
    const serial = hashDigits(sku, 9)
    const twelve = `${numericPrefix}${serial}`.slice(0, 12)
    return `${twelve}${ean13CheckDigit(twelve)}`
  }
  // UPCA
  const numericPrefix = (prefix.replace(/\D/g, '') || '0').slice(0, 1)
  const serial = hashDigits(sku, 10)
  const eleven = `${numericPrefix}${serial}`.slice(0, 11)
  return `${eleven}${upcaCheckDigit(eleven)}`
}

export function applyProductBarcodes<T extends Product>(products: T[], config: LabelingConfig): T[] {
  if (!config.barcodeEnabled || !config.skuLevelEnabled) return products
  return products.map((p) => ({
    ...p,
    barcode: p.barcode || generateSkuBarcode(p.sku, config),
  }))
}

type QrContext = {
  productId: string
  sku: string
  name: string
  unitType: LabelUnitType
  uniqueId: string
  lotId: string
  facilityId: string
  barcode?: string
}

export function renderTemplate(template: string, ctx: Record<string, string>): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) => ctx[key] ?? '')
}

export function buildQrPayload(config: LabelingConfig, ctx: QrContext): string {
  const all: Record<string, string> = {
    productId: ctx.productId,
    sku: ctx.sku,
    name: ctx.name,
    unitType: ctx.unitType,
    uniqueId: ctx.uniqueId,
    lotId: ctx.lotId,
    facilityId: ctx.facilityId,
    barcode: ctx.barcode || '',
  }
  const enabled = new Set(config.qrPayloadFields)
  // Keep template tokens; drop disabled fields from a pipe-separated fallback if template empty.
  if (config.qrPayloadTemplate.trim()) {
    return renderTemplate(config.qrPayloadTemplate, all)
  }
  return [...enabled].map((f) => all[f]).filter(Boolean).join('|')
}

export function isUnitLevelEnabled(config: LabelingConfig, unitType: LabelUnitType): boolean {
  if (unitType === 'bottle') return config.bottleQrEnabled
  if (unitType === 'pack') return config.packQrEnabled
  return config.palletQrEnabled
}

export function createUnitLabel(opts: {
  id: string
  product: Product
  lotId: string
  unitType: LabelUnitType
  uniqueId: string
  facilityId: string
  createdAt: string
  config: LabelingConfig
}): UnitLabel | null {
  if (!isUnitLevelEnabled(opts.config, opts.unitType)) return null
  const qrPayload = buildQrPayload(opts.config, {
    productId: opts.product.id,
    sku: opts.product.sku,
    name: opts.product.name,
    unitType: opts.unitType,
    uniqueId: opts.uniqueId,
    lotId: opts.lotId,
    facilityId: opts.facilityId,
    barcode: opts.product.barcode,
  })
  return {
    id: opts.id,
    productId: opts.product.id,
    lotId: opts.lotId,
    unitType: opts.unitType,
    uniqueId: opts.uniqueId,
    qrPayload,
    createdAt: opts.createdAt,
  }
}

export function formatSkuLabelLine(config: LabelingConfig, product: Product): string {
  return renderTemplate(config.skuLabelTemplate, {
    name: product.name,
    sku: product.sku,
    barcode: product.barcode || '',
    productId: product.id,
  })
}

export function formatUnitLabelLine(
  config: LabelingConfig,
  product: Product,
  label: UnitLabel,
): string {
  return renderTemplate(config.unitLabelTemplate, {
    name: product.name,
    sku: product.sku,
    unitType: label.unitType,
    uniqueId: label.uniqueId,
    lotId: label.lotId,
    productId: product.id,
  })
}
