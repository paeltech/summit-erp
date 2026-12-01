<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const data = await api('/api/procurement')
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Requisitions"
      subtitle="Planned bulk intake requests before purchase orders."
    >
      <template #actions>
        <NuxtLink to="/make-and-trace/procurement/requisitions/new">
          <UiButton>New requisition</UiButton>
        </NuxtLink>
      </template>
    </DomainPageHeader>
    <DomainDataTable
      :columns="[
        { key: 'id', label: 'ID' },
        { key: 'supplier', label: 'Supplier' },
        { key: 'product', label: 'Product' },
        { key: 'plannedLitres', label: 'Litres' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="data.requisitions"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>