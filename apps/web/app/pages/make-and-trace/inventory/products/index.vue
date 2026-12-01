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

const productFields = [
  { key: 'sku', label: 'SKU', type: 'text' as const, required: true },
  { key: 'name', label: 'Name', type: 'text' as const, required: true },
  { key: 'family', label: 'Category id', type: 'text' as const, required: true },
  {
    key: 'itemType',
    label: 'Item type',
    type: 'select' as const,
    required: true,
    options: [
      { value: 'finished_good', label: 'Finished good' },
      { value: 'raw_material', label: 'Raw material' },
      { value: 'packaging', label: 'Packaging' },
    ],
  },
  { key: 'uom', label: 'UoM', type: 'text' as const, required: true },
  { key: 'unitCost', label: 'Unit cost (TZS)', type: 'number' as const },
  { key: 'barcode', label: 'Barcode', type: 'text' as const },
  { key: 'status', label: 'Status', type: 'text' as const },
]
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Product labels"
      subtitle="SKU barcodes for finished goods and materials. Symbology and prefixes are set in Admin → Configuration."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="make"
          hide-globals
          :filters="filters"
          :categories="config?.productCategories"
          :suppliers="[]"
          :qc-statuses="config?.qcStatuses"
          :status-options="[{ id: 'Active', label: 'Active' }, { id: 'Inactive', label: 'Inactive' }]"
          @update:family="setFilter('family', $event)"
          @update:supplier-id="setFilter('supplierId', $event)"
          @update:qc-status="setFilter('qcStatus', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <DomainEntityCrudPanel
          resource="products"
          label="Product"
          :fields="productFields"
          :can-write="can('inventory.transfer') || can('admin.*')"
          :defaults="{ family: 'wine', itemType: 'finished_good', uom: 'btl', status: 'Active' }"
          @saved="refresh()"
        />
        <NuxtLink to="/admin/configuration"><UiButton variant="outline" size="sm">Configure labeling</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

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
