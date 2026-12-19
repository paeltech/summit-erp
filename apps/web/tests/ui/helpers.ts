import { computed, ref } from 'vue'

export const adminUser = {
  id: 'u-admin',
  email: 'admin@summit.local',
  name: 'Amina Mwanga',
  role: 'admin',
  facilityId: 'fac-moshi',
  permissions: ['admin.*'],
}

export function adminSession(overrides: Record<string, unknown> = {}) {
  const user = ref({ ...adminUser })
  return {
    user,
    pending: ref(false),
    demoMode: computed(() => false),
    refresh: async () => undefined,
    login: async () => user.value,
    logout: async () => undefined,
    can: (permission: string) =>
      user.value.permissions.includes('admin.*') || user.value.permissions.includes(permission),
    ...overrides,
  }
}

export const wineProduct = {
  id: 'p-red',
  sku: 'SW-RED-750',
  name: 'Summit Reserve Wine – Red Blend',
  family: 'wine',
  itemType: 'finished_good',
  uom: 'L',
  fillMl: 750,
  brand: 'Summit Reserve Wine',
  vintage: '2024',
  origin: 'Tanzania',
  abv: 13.5,
  barcode: 'SUM-SW-RED-750',
  version: 1,
  status: 'approved',
  categoryLabel: 'Wine',
  labelLine: 'Summit Reserve Wine – Red Blend · SW-RED-750 · SUM-SW-RED-750',
  href: '/make-and-trace/inventory/products/p-red',
}

export const labelingOn = {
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

export function tenantConfig(labeling = labelingOn) {
  return {
    productCategories: [{ id: 'wine', label: 'Wine', active: true, uom: 'L' }],
    procurementCategories: [{ id: 'wine', label: 'Bulk wine', active: true, uom: 'L' }],
    crmRegions: [{ id: 'Northern', label: 'Northern', active: true }],
    accountTypes: [{ id: 'Retail', label: 'Retail', active: true }],
    departments: [{ id: 'Warehouse', label: 'Warehouse', active: true }],
    priorities: [{ id: 'High', label: 'High', active: true }],
    qcStatuses: [{ id: 'Released', label: 'Released', active: true }],
    labeling,
  }
}
