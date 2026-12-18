<script setup lang="ts">
import { BARCODE_SYMBOLOGIES, QR_PAYLOAD_FIELD_OPTIONS } from '../../../lib/labeling-options'

type ConfigOption = { id: string; label: string; active: boolean; uom?: string }
type LabelingConfig = {
  barcodeEnabled: boolean
  barcodeSymbology: 'CODE128' | 'EAN13' | 'UPCA'
  barcodePrefix: string
  skuLevelEnabled: boolean
  bottleQrEnabled: boolean
  packQrEnabled: boolean
  palletQrEnabled: boolean
  qrPayloadFields: string[]
  qrPayloadTemplate: string
  skuLabelTemplate: string
  unitLabelTemplate: string
}
type TenantConfig = {
  productCategories: ConfigOption[]
  procurementCategories: ConfigOption[]
  crmRegions: ConfigOption[]
  accountTypes: ConfigOption[]
  departments: ConfigOption[]
  priorities: ConfigOption[]
  qcStatuses: ConfigOption[]
  labeling: LabelingConfig
}

definePageMeta({ layout: 'app' })
const api = useApiFetch()
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { data, error, refresh: refreshConfig } = await useAsyncData('admin-config', () => api<TenantConfig>('/api/admin/config'))
const draft = ref<TenantConfig | null>(null)
const saving = ref(false)
const message = ref('')
const newLabel = ref<Record<string, string>>({})

watch(
  data,
  (v) => {
    if (v) draft.value = JSON.parse(JSON.stringify(v)) as TenantConfig
  },
  { immediate: true },
)

const taxonomySections: { key: Exclude<keyof TenantConfig, 'labeling'>; title: string; hint: string }[] = [
  { key: 'procurementCategories', title: 'Procurement categories', hint: 'Bulk wine, bottles, corks, labels, cartons, ingredients, chemicals…' },
  { key: 'productCategories', title: 'Product / material categories', hint: 'Used across inventory, quality, and production filters.' },
  { key: 'crmRegions', title: 'CRM regions', hint: 'Sell & Settle territory filters.' },
  { key: 'accountTypes', title: 'Account types', hint: 'Distributor, hospitality, retail…' },
  { key: 'departments', title: 'Departments', hint: 'Workforce and Run & Improve filters.' },
  { key: 'priorities', title: 'Priorities', hint: 'Maintenance and action priorities.' },
  { key: 'qcStatuses', title: 'QC statuses', hint: 'Quality disposition filters.' },
]

function slugify(label: string) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function addOption(key: Exclude<keyof TenantConfig, 'labeling'>) {
  if (!draft.value) return
  const label = (newLabel.value[key] || '').trim()
  if (!label) return
  const id = slugify(label)
  if (draft.value[key].some((o) => o.id === id)) {
    message.value = `Option “${id}” already exists in ${key}`
    return
  }
  draft.value[key].push({ id, label, active: true, uom: key.includes('procurement') || key.includes('product') ? 'ea' : undefined })
  newLabel.value[key] = ''
}

function toggleField(field: string) {
  if (!draft.value) return
  const list = draft.value.labeling.qrPayloadFields
  const idx = list.indexOf(field)
  if (idx >= 0) list.splice(idx, 1)
  else list.push(field)
}

async function save() {
  if (!draft.value) return
  saving.value = true
  message.value = ''
  try {
    const res = await api<{ config: TenantConfig }>('/api/admin/config', {
      method: 'PUT',
      body: draft.value,
    })
    draft.value = JSON.parse(JSON.stringify(res.config)) as TenantConfig
    message.value = 'Configuration saved. Filters and labeling settings apply across modules.'
    await refreshConfig()
  } catch (e: unknown) {
    message.value = e instanceof Error ? e.message : 'Save failed'
  } finally {
    saving.value = false
  }
}

function toggle(opt: ConfigOption) {
  opt.active = !opt.active
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Module configuration"
      subtitle="Taxonomies for filters and procurement, plus product barcode / unit QR labeling."
    >
      <template #actions>
        <UiButton :disabled="saving || !draft" @click="save()">{{ saving ? 'Saving…' : 'Save configuration' }}</UiButton>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Admin configuration requires the admin role. {{ error.message }}
    </div>

    <p v-if="message" class="text-sm text-muted">{{ message }}</p>

    <template v-if="draft">
      <UiCard class="space-y-4 p-4">
        <div>
          <h3 class="text-sm font-medium text-ink">Product labeling</h3>
          <p class="text-xs text-muted">
            SKU barcodes and bottle / pack / pallet QR codes. Operators view and print them under Inventory → Product labels and finished-lot pages.
          </p>
        </div>

        <div class="grid gap-4 md:grid-cols-2">
          <label class="flex items-center gap-2 text-sm">
            <input v-model="draft.labeling.barcodeEnabled" type="checkbox" />
            Enable barcodes
          </label>
          <label class="flex items-center gap-2 text-sm">
            <input v-model="draft.labeling.skuLevelEnabled" type="checkbox" />
            SKU-level barcodes
          </label>
          <label class="flex items-center gap-2 text-sm">
            <input v-model="draft.labeling.bottleQrEnabled" type="checkbox" />
            Bottle QR
          </label>
          <label class="flex items-center gap-2 text-sm">
            <input v-model="draft.labeling.packQrEnabled" type="checkbox" />
            Pack (case) QR
          </label>
          <label class="flex items-center gap-2 text-sm">
            <input v-model="draft.labeling.palletQrEnabled" type="checkbox" />
            Pallet QR
          </label>
        </div>

        <div class="grid gap-3 md:grid-cols-2">
          <div>
            <UiLabel class="mb-1">Barcode symbology</UiLabel>
            <select
              v-model="draft.labeling.barcodeSymbology"
              class="flex h-9 w-full rounded-md border border-input bg-surface px-3 text-sm"
            >
              <option v-for="s in BARCODE_SYMBOLOGIES" :key="s.id" :value="s.id">{{ s.label }}</option>
            </select>
          </div>
          <div>
            <UiLabel class="mb-1">Barcode prefix</UiLabel>
            <UiInput v-model="draft.labeling.barcodePrefix" placeholder="SUM or 629…" />
          </div>
        </div>

        <div>
          <UiLabel class="mb-1">QR payload fields</UiLabel>
          <div class="flex flex-wrap gap-3">
            <label
              v-for="field in QR_PAYLOAD_FIELD_OPTIONS"
              :key="field.id"
              class="flex items-center gap-2 text-xs text-muted"
            >
              <input
                type="checkbox"
                :checked="draft.labeling.qrPayloadFields.includes(field.id)"
                @change="toggleField(field.id)"
              />
              {{ field.label }}
            </label>
          </div>
        </div>

        <div>
          <UiLabel class="mb-1">QR payload template</UiLabel>
          <UiInput v-model="draft.labeling.qrPayloadTemplate" placeholder="SUMMIT|{sku}|{unitType}|{uniqueId}|{lotId}" />
          <p class="mt-1 text-[11px] text-muted">Tokens: {productId} {sku} {name} {unitType} {uniqueId} {lotId} {facilityId}</p>
        </div>
        <div>
          <UiLabel class="mb-1">SKU label template</UiLabel>
          <UiInput v-model="draft.labeling.skuLabelTemplate" placeholder="{name} · {sku} · {barcode}" />
        </div>
        <div>
          <UiLabel class="mb-1">Unit label template</UiLabel>
          <UiInput v-model="draft.labeling.unitLabelTemplate" placeholder="{name} · {unitType} · {uniqueId}" />
        </div>
      </UiCard>

      <UiCard v-for="section in taxonomySections" :key="section.key" class="space-y-3 p-4">
        <div>
          <h3 class="text-sm font-medium text-ink">{{ section.title }}</h3>
          <p class="text-xs text-muted">{{ section.hint }}</p>
        </div>
        <ul class="divide-y divide-border rounded-lg border border-border">
          <li v-for="opt in draft[section.key]" :key="opt.id" class="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
            <span class="min-w-0 flex-1 font-medium">{{ opt.label }}</span>
            <span class="text-xs text-muted">id · {{ opt.id }}</span>
            <span v-if="opt.uom" class="text-xs text-muted">uom · {{ opt.uom }}</span>
            <label class="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" :checked="opt.active" @change="toggle(opt)" />
              Active
            </label>
          </li>
        </ul>
        <div class="flex flex-wrap gap-2">
          <UiInput v-model="newLabel[section.key]" :placeholder="`Add ${section.title.toLowerCase()}…`" class="max-w-xs" />
          <UiButton variant="secondary" size="sm" @click="addOption(section.key)">Add</UiButton>
        </div>
      </UiCard>
    </template>
  </div>
</template>
