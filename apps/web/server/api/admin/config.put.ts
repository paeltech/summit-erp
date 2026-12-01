import { z } from 'zod'
import { useStore, persistStore } from '../../domain/store'
import { requireUser } from '../../utils/session'
import { assertCan } from '../../domain/permissions'
import { postEvent } from '../../utils/posting'
import type { ConfigOption, LabelingConfig, TenantConfig } from '../../domain/types'

const optionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  active: z.boolean(),
  uom: z.string().optional(),
})

const labelingSchema = z.object({
  barcodeEnabled: z.boolean(),
  barcodeSymbology: z.enum(['CODE128', 'EAN13', 'UPCA']),
  barcodePrefix: z.string(),
  skuLevelEnabled: z.boolean(),
  bottleQrEnabled: z.boolean(),
  packQrEnabled: z.boolean(),
  palletQrEnabled: z.boolean(),
  qrPayloadFields: z.array(
    z.enum(['productId', 'sku', 'name', 'unitType', 'uniqueId', 'lotId', 'facilityId']),
  ),
  qrPayloadTemplate: z.string(),
  skuLabelTemplate: z.string(),
  unitLabelTemplate: z.string(),
})

const schema = z.object({
  productCategories: z.array(optionSchema).optional(),
  procurementCategories: z.array(optionSchema).optional(),
  crmRegions: z.array(optionSchema).optional(),
  accountTypes: z.array(optionSchema).optional(),
  departments: z.array(optionSchema).optional(),
  priorities: z.array(optionSchema).optional(),
  qcStatuses: z.array(optionSchema).optional(),
  labeling: labelingSchema.optional(),
})

export default defineEventHandler(async (event) => {
  const user = await requireUser(event)
  assertCan(user.role, 'admin.*')
  const body = schema.parse(await readBody(event))
  const store = useStore()

  const keys = Object.keys(body) as (keyof TenantConfig)[]
  for (const key of keys) {
    if (key === 'labeling') {
      if (body.labeling) store.config.labeling = body.labeling as LabelingConfig
      continue
    }
    const next = body[key] as ConfigOption[] | undefined
    if (next) store.config[key] = next
  }

  postEvent(user, {
    type: 'TenantConfigUpdated',
    sourceType: 'TenantConfig',
    sourceId: 'config',
    idempotencyKey: `cfg-${Date.now()}`,
    payload: { keys },
  })

  await persistStore()
  return { config: store.config }
})
