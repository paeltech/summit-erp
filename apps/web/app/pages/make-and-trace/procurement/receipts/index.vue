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
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Goods receipts" subtitle="Posted GRNs with quantity variances and incoming lots." />
    <DomainDataTable
      :columns="[
        { key: 'id', label: 'GRN' },
        { key: 'supplierLot', label: 'Supplier lot' },
        { key: 'date', label: 'Date' },
        { key: 'measuredQty', label: 'Quantity' },
        { key: 'measure', label: 'Measure' },
        { key: 'varianceQty', label: 'Variance' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="receiptRows"
      :row-link="(row) => `/make-and-trace/procurement/receipts/${row.id}`"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>
