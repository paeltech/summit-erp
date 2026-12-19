<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const data = await api('/api/procurement')
const tripRows = computed(() =>
  (data.trips || []).map((row) =>
    withMeasure({
      ...row,
      plannedQty: row.plannedQty ?? row.plannedLitres ?? 0,
    }),
  ),
)
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Inbound trips" subtitle="Scheduled tanker movements tied to open POs.">
      <template #actions>
        <NuxtLink to="/make-and-trace/procurement/trips/schedule">
          <UiButton>Schedule trip</UiButton>
        </NuxtLink>
      </template>
    </DomainPageHeader>
    <DomainDataTable
      :columns="[
        { key: 'id', label: 'Trip' },
        { key: 'supplier', label: 'Supplier' },
        { key: 'vehicle', label: 'Vehicle' },
        { key: 'driver', label: 'Driver' },
        { key: 'plannedQty', label: 'Quantity' },
        { key: 'measure', label: 'Measure' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="tripRows"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>