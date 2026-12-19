<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { queryParams } = useWorkspaceFilters('make')
const { data } = await useAsyncData(
  () => `procurement-receipts-${queryParams.value.range}-${queryParams.value.facility}`,
  () => api('/api/procurement', { query: queryParams.value }),
  { watch: [queryParams] },
)
const receiptRows = computed(() =>
  (data.value?.receipts || []).map((row) =>
    withMeasure({
      ...row,
      measuredQty: row.measuredQty ?? row.measuredLitres ?? 0,
      varianceQty: row.varianceQty ?? row.varianceLitres ?? 0,
      date: row.date || row.postedAt || '',
    }),
  ),
)

async function onReceiptAction(row: Record<string, unknown>, action: string) {
  if (action === 'open') await navigateTo(`/make-and-trace/procurement/receipts/${row.id}`)
  if (action === 'trace') await navigateTo(`/make-and-trace/traceability?q=${row.incomingLotId}`)
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Goods receipts" subtitle="Posted GRNs with quantity variances and incoming lots." />
    <DomainDataTable
      :columns="[
        { key: 'id', label: 'GRN' },
        { key: 'date', label: 'Date' },
        { key: 'supplierLot', label: 'Supplier lot' },
        { key: 'measuredQty', label: 'Quantity' },
        { key: 'measure', label: 'Measure' },
        { key: 'varianceQty', label: 'Variance' },
        { key: 'status', label: 'Status' },
        { key: 'actions', label: 'Actions', sortable: false, searchable: false },
      ]"
      :rows="receiptRows"
      :row-link="(row) => `/make-and-trace/procurement/receipts/${row.id}`"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
      <template #cell-actions="{ row }">
        <DomainRowActions
          :row-id="String(row.id)"
          :actions="[
            { id: 'open', label: 'Open receipt' },
            { id: 'trace', label: 'Trace lot', permission: 'trace.read', hidden: !row.incomingLotId },
          ]"
          @select="onReceiptAction(row, $event)"
        />
      </template>
    </DomainDataTable>
  </div>
</template>
