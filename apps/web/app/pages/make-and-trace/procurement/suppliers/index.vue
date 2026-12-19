<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { can } = useSession()
const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('make')
const { data: config } = await useAsyncData('workspace-config-suppliers', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'procurement-suppliers',
  () => api('/api/procurement', { query: queryParams.value }),
  { watch: [queryParams] },
)

const crud = ref<{ openEdit: (row: Record<string, unknown>) => void; remove: (row: Record<string, unknown>) => Promise<void> } | null>(null)

const supplierFields = [
  { key: 'name', label: 'Name', type: 'text' as const, required: true },
  { key: 'terms', label: 'Terms', type: 'text' as const },
  { key: 'leadDays', label: 'Lead days', type: 'number' as const },
  { key: 'status', label: 'Status', type: 'text' as const },
]

const suppliers = computed(() => {
  const rows = data.value?.suppliers || []
  const q = filters.value.q?.toLowerCase() || ''
  const status = filters.value.status
  return rows.filter((s) => {
    if (status && status !== 'all' && s.status !== status) return false
    if (q && !`${s.name} ${s.id} ${s.terms} ${s.suppliesSummary || ''} ${(s.supplies || []).join(' ')}`.toLowerCase().includes(q)) {
      return false
    }
    return true
  })
})

const supplierColumns = computed(() => {
  const columns = [
    { key: 'name', label: 'Supplier' },
    { key: 'suppliesSummary', label: 'Supplies' },
    { key: 'terms', label: 'Terms' },
    { key: 'leadDays', label: 'Lead days' },
    { key: 'status', label: 'Status' },
  ]
  if ((data.value?.suppliers || []).some((row: { date?: string }) => row.date)) {
    columns.splice(1, 0, { key: 'date', label: 'Date' })
  }
  columns.push({ key: 'actions', label: 'Actions', sortable: false, searchable: false })
  return columns
})

function supplierActions() {
  return [
    { id: 'edit', label: 'Edit', permission: 'procurement.write' },
    { id: 'delete', label: 'Delete', permission: 'procurement.write', danger: true },
  ]
}

async function onSupplierAction(row: Record<string, unknown>, action: string) {
  if (action === 'edit') crud.value?.openEdit(row)
  if (action === 'delete') await crud.value?.remove(row)
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Suppliers" subtitle="Inbound supply partners and commercial terms.">
      <template #actions>
        <DomainWorkspaceFilters
          scope="make"
          hide-globals
          :filters="filters"
          :suppliers="data?.suppliers"
          :categories="config?.procurementCategories"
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
          ref="crud"
          resource="suppliers"
          label="Supplier"
          :fields="supplierFields"
          :can-write="can('procurement.write')"
          :defaults="{ terms: 'Net 30', leadDays: 7, status: 'Active' }"
          @saved="refresh()"
        />
      </template>
    </DomainPageHeader>
    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <DomainDataTable
      v-else
      :columns="supplierColumns"
      :rows="suppliers"
      :row-link="(row) => `/make-and-trace/procurement/suppliers/${row.id}`"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
      <template #cell-actions="{ row }">
        <DomainRowActions :row-id="String(row.id)" :actions="supplierActions()" @select="onSupplierAction(row, $event)" />
      </template>
    </DomainDataTable>
  </div>
</template>
