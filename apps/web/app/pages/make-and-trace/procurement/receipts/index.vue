<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const data = await api('/api/procurement')
const receiptRows = computed(() =>
  (data.receipts || []).map((row) =>
    withMeasure({
      ...row,
      measuredQty: row.measuredQty ?? row.measuredLitres ?? 0,
      varianceQty: row.varianceQty ?? row.varianceLitres ?? 0,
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