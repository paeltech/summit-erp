<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { can } = useSession()
const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('make')
const { data: config } = await useAsyncData('workspace-config-products', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'products-labels',
  () => api('/api/products', { query: queryParams.value }),
  { watch: [queryParams] },
)

const canWrite = computed(() => can('inventory.transfer') || can('admin.*'))
const createOpen = ref(false)
const saving = ref(false)
const saveError = ref('')
const form = reactive({
  sku: '',
  name: '',
  family: 'wine',
  itemType: 'finished_good',
  uom: 'btl',
  fillMl: '750',
  brand: '',
  vintage: '',
  origin: '',
  abv: '',
  unitCost: '',
  status: 'draft',
})

const itemTypeOptions = [
  { value: 'finished_good', label: 'Finished good' },
  { value: 'raw_material', label: 'Raw material' },
  { value: 'packaging', label: 'Packaging' },
]

function openCreate() {
  saveError.value = ''
  form.sku = ''
  form.name = ''
  form.family = 'wine'
  form.itemType = 'finished_good'
  form.uom = 'btl'
  form.fillMl = '750'
  form.brand = ''
  form.vintage = ''
  form.origin = ''
  form.abv = ''
  form.unitCost = ''
  form.status = 'draft'
  createOpen.value = true
}

async function saveProduct() {
  if (!canWrite.value) return
  saving.value = true
  saveError.value = ''
  try {
    await api('/api/entities/products', {
      method: 'POST',
      body: {
        sku: form.sku,
        name: form.name,
        family: form.family,
        itemType: form.itemType,
        uom: form.uom,
        fillMl: form.fillMl ? Number(form.fillMl) : undefined,
        brand: form.brand || undefined,
        vintage: form.vintage || undefined,
        origin: form.origin || undefined,
        abv: form.abv ? Number(form.abv) : undefined,
        unitCost: form.unitCost ? Number(form.unitCost) : undefined,
        status: form.status || 'draft',
      },
    })
    createOpen.value = false
    await refresh()
  } catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }; message?: string }
    saveError.value = err?.data?.statusMessage || err?.message || 'Save failed'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Product labels"
      subtitle="SKU barcodes for finished goods and materials. Wine finished goods also carry brand, vintage, origin, and ABV."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="make"
          hide-globals
          :filters="filters"
          :categories="config?.productCategories"
          :suppliers="[]"
          :qc-statuses="config?.qcStatuses"
          :status-options="[
            { id: 'approved', label: 'Approved' },
            { id: 'draft', label: 'Draft' },
            { id: 'Active', label: 'Active' },
            { id: 'Inactive', label: 'Inactive' },
          ]"
          @update:family="setFilter('family', $event)"
          @update:supplier-id="setFilter('supplierId', $event)"
          @update:qc-status="setFilter('qcStatus', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <UiButton v-if="canWrite" size="sm" @click="openCreate">New product</UiButton>
        <NuxtLink to="/admin/configuration"><UiButton variant="outline" size="sm">Configure labeling</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <UiDialog v-model:open="createOpen" title="New product" description="Create a product master record. Bottled wine finished goods need brand, vintage, origin, and ABV.">
      <UiForm data-testid="product-wine-form" class="space-y-3" @submit="saveProduct">
        <UiFormField>
          <UiLabel for="product-sku">SKU</UiLabel>
          <UiInput id="product-sku" v-model="form.sku" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="product-name">Name</UiLabel>
          <UiInput id="product-name" v-model="form.name" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="product-family">Category id</UiLabel>
          <UiInput id="product-family" v-model="form.family" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="product-item-type">Item type</UiLabel>
          <UiSelect id="product-item-type" v-model="form.itemType" :options="itemTypeOptions" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="product-uom">UoM</UiLabel>
          <UiInput id="product-uom" v-model="form.uom" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="product-fill">Fill (ml)</UiLabel>
          <UiInput id="product-fill" v-model="form.fillMl" type="number" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="product-brand">Brand</UiLabel>
          <UiInput id="product-brand" v-model="form.brand" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="product-vintage">Vintage</UiLabel>
          <UiInput id="product-vintage" v-model="form.vintage" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="product-origin">Origin</UiLabel>
          <UiInput id="product-origin" v-model="form.origin" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="product-abv">ABV</UiLabel>
          <UiInput id="product-abv" v-model="form.abv" type="number" />
        </UiFormField>
        <p v-if="saveError" class="text-xs text-status-danger-fg">{{ saveError }}</p>
        <div class="flex justify-end gap-2">
          <UiButton type="button" variant="ghost" size="sm" @click="createOpen = false">Cancel</UiButton>
          <UiButton type="submit" size="sm" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</UiButton>
        </div>
      </UiForm>
    </UiDialog>

    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      {{ error.message }}
    </div>

    <template v-else-if="data">
      <p class="text-sm text-muted">
        Symbology · {{ data.labeling.barcodeSymbology }}
        · prefix · {{ data.labeling.barcodePrefix || '—' }}
        · SKU barcodes {{ data.labeling.skuLevelEnabled && data.labeling.barcodeEnabled ? 'on' : 'off' }}
        · {{ data.products.length }} in scope
      </p>
      <DomainDataTable
        :columns="[
          { key: 'sku', label: 'SKU' },
          { key: 'name', label: 'Product' },
          { key: 'brand', label: 'Brand' },
          { key: 'categoryLabel', label: 'Category' },
          { key: 'barcode', label: 'Barcode' },
          { key: 'itemType', label: 'Type' },
        ]"
        :rows="data.products"
        :row-link="(row) => String(row.href)"
      />
    </template>
  </div>
</template>
