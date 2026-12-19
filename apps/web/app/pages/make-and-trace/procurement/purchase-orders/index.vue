<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { can } = useSession()
const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('make')
const { data: config } = await useAsyncData('workspace-config-pos', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'procurement-pos',
  () => api('/api/procurement', { query: queryParams.value }),
  { watch: [queryParams] },
)

const purchaseOrderRows = computed(() =>
  (data.value?.purchaseOrders || []).map((row) =>
    withMeasure({
      ...row,
      plannedQty: row.plannedQty ?? row.plannedLitres ?? 0,
      date: row.date || row.createdAt || '',
    }),
  ),
)

const poFields = [
  { key: 'supplierId', label: 'Supplier ID', type: 'text' as const, required: true },
  { key: 'productId', label: 'Product ID', type: 'text' as const, required: true },
  { key: 'plannedQty', label: 'Planned qty', type: 'number' as const, required: true },
  { key: 'uom', label: 'UoM', type: 'text' as const, required: true },
  { key: 'unitCost', label: 'Unit cost', type: 'number' as const },
  { key: 'status', label: 'Status', type: 'text' as const },
]
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Purchase orders" subtitle="Committed supplier orders ready for inbound trips.">
      <template #actions>
        <DomainWorkspaceFilters
          scope="make"
          hide-globals
          :filters="filters"
          :suppliers="data?.suppliers"
          :categories="config?.procurementCategories"
          :qc-statuses="config?.qcStatuses"
          :status-options="[{ id: 'Open', label: 'Open' }, { id: 'Received', label: 'Received' }, { id: 'Closed', label: 'Closed' }]"
          @update:family="setFilter('family', $event)"
          @update:supplier-id="setFilter('supplierId', $event)"
          @update:qc-status="setFilter('qcStatus', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <DomainEntityCrudPanel
          resource="purchaseOrders"
          label="Purchase order"
          :fields="poFields"
          :can-write="can('procurement.write')"
          :defaults="{
            supplierId: data?.suppliers?.[0]?.id || '',
            productId: '',
            plannedQty: 1000,
            uom: 'L',
            status: 'Open',
          }"
          @saved="refresh()"
        />
      </template>
    </DomainPageHeader>
    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <DomainDataTable
      v-else-if="data"
      :columns="[
        { key: 'id', label: 'PO' },
        { key: 'supplier', label: 'Supplier' },
        { key: 'product', label: 'Product' },
        { key: 'date', label: 'Date' },
        { key: 'plannedQty', label: 'Quantity' },
        { key: 'measure', label: 'Measure' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="purchaseOrderRows"
      :row-link="(row) => `/make-and-trace/procurement/purchase-orders/${row.id}`"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>
