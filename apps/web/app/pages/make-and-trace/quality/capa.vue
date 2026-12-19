<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/quality', { query: queryParams.value })
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Corrective actions" subtitle="Quality-linked action items from posted holds and metrics." />
    <DomainDataTable
      :columns="[
        { key: 'title', label: 'Action' },
        { key: 'owner', label: 'Owner' },
        { key: 'dueAt', label: 'Due' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="data.capa"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>