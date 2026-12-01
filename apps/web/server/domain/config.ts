import type { ConfigOption, TenantConfig } from './types'
import { createDefaultLabelingConfig } from './labeling'

const opt = (id: string, label: string, uom?: string): ConfigOption => ({
  id,
  label,
  active: true,
  uom,
})

/** Default tenant taxonomies — editable via Admin → Configuration. */
export function createDefaultConfig(): TenantConfig {
  return {
    labeling: createDefaultLabelingConfig(),
    productCategories: [
      opt('wine', 'Wine', 'L'),
      opt('juice', 'Juice', 'L'),
      opt('csd', 'CSD', 'L'),
      opt('bottles', 'Bottles', 'ea'),
      opt('closures', 'Closures / corks', 'ea'),
      opt('labels', 'Labels & stamps', 'ea'),
      opt('cartons', 'Cartons & packaging', 'ea'),
      opt('ingredients', 'Ingredients (sugar, syrup)', 'kg'),
      opt('chemicals', 'Chemicals & CIP', 'kg'),
    ],
    procurementCategories: [
      opt('wine', 'Bulk wine', 'L'),
      opt('juice', 'Juice concentrate', 'L'),
      opt('csd', 'CSD syrup', 'L'),
      opt('bottles', 'Glass / PET bottles', 'ea'),
      opt('closures', 'Corks & closures', 'ea'),
      opt('labels', 'Labels & TRA stamps', 'ea'),
      opt('cartons', 'Cases & packaging', 'ea'),
      opt('ingredients', 'Sugar & ingredients', 'kg'),
      opt('chemicals', 'Process chemicals', 'kg'),
    ],
    crmRegions: [
      opt('Northern', 'Northern'),
      opt('Coastal', 'Coastal'),
      opt('Islands', 'Islands'),
      opt('Southern', 'Southern'),
      opt('Lake', 'Lake'),
    ],
    accountTypes: [
      opt('Distributor', 'Distributor'),
      opt('Hospitality', 'Hospitality'),
      opt('Retail', 'Retail'),
      opt('On-premise', 'On-premise'),
    ],
    departments: [
      opt('Warehouse', 'Warehouse'),
      opt('Production', 'Production'),
      opt('Quality', 'Quality'),
      opt('Maintenance', 'Maintenance'),
      opt('Logistics', 'Logistics'),
      opt('Sales', 'Sales'),
      opt('Finance', 'Finance'),
    ],
    priorities: [opt('High', 'High'), opt('Medium', 'Medium'), opt('Low', 'Low')],
    qcStatuses: [opt('QC Hold', 'QC Hold'), opt('Released', 'Released')],
  }
}

export function activeOptions(list: ConfigOption[]): ConfigOption[] {
  return list.filter((o) => o.active)
}
