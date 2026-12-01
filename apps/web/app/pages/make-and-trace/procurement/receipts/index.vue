<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const data = await api('/api/procurement')
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Goods receipts" subtitle="Posted GRNs with litre variances and incoming lots." />
    <DomainDataTable
      :columns="[
        { key: 'id', label: 'GRN' },
        { key: 'supplierLot', label: 'Supplier lot' },
        { key: 'measuredLitres', label: 'Measured (L)' },
        { key: 'varianceLitres', label: 'Variance' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="data.receipts"
      :row-link="(row) => `/make-and-trace/procurement/receipts/${row.id}`"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>