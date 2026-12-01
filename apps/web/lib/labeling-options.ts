/** Shared labeling option lists for admin UI (safe for client + server). */

export const QR_PAYLOAD_FIELD_OPTIONS = [
  { id: 'productId', label: 'Product id' },
  { id: 'sku', label: 'SKU' },
  { id: 'name', label: 'Product name' },
  { id: 'unitType', label: 'Unit type' },
  { id: 'uniqueId', label: 'Unique unit id' },
  { id: 'lotId', label: 'Lot id' },
  { id: 'facilityId', label: 'Facility id' },
] as const

export const BARCODE_SYMBOLOGIES = [
  { id: 'CODE128', label: 'Code 128 (alphanumeric SKU)' },
  { id: 'EAN13', label: 'EAN-13 (retail)' },
  { id: 'UPCA', label: 'UPC-A (retail NA)' },
] as const
