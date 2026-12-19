<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/quality', { query: queryParams.value })
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Product specifications" subtitle="Approved SKU versions tied to inspection thresholds." />
    <DomainDataTable
      :columns="[
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: 'Product' },
        { key: 'family', label: 'Family' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="data.specs"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>