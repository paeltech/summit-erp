<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const route = useRoute()
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/procurement', { query: queryParams.value })
const supplier = computed(() => data.suppliers.find((s) => s.id === route.params.id))
const orders = computed(() =>
  data.purchaseOrders
    .filter((p) => p.supplierId === route.params.id)
    .map((row) =>
      withMeasure({
        ...row,
        plannedQty: row.plannedQty ?? row.plannedLitres ?? 0,
        date: row.date || row.createdAt || '',
      }),
    ),
)
const supplies = computed(() => supplier.value?.supplies || [])
</script>

<template>
  <div v-if="supplier" class="space-y-6">
    <DomainPageHeader :title="supplier.name" :subtitle="supplier.terms" />
    <div class="grid gap-4 md:grid-cols-3">
      <UiCard class="p-4">
        <p class="text-xs text-muted">Lead time</p>
        <p class="font-medium">{{ supplier.leadDays }} days</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Status</p>
        <DomainStatusBadge :value="supplier.status" />
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Open POs</p>
        <p class="font-medium">{{ orders.length }}</p>
      </UiCard>
    </div>
    <UiCard class="p-4">
      <p class="text-xs text-muted">Supplies</p>
      <ul v-if="supplies.length" class="mt-2 space-y-1 text-sm">
        <li v-for="item in supplies" :key="item">{{ item }}</li>
      </ul>
      <p v-else class="mt-2 text-sm text-muted">No purchase history yet.</p>
    </UiCard>
    <DomainDataTable
      :columns="[
        { key: 'id', label: 'PO' },
        { key: 'product', label: 'Product' },
        { key: 'date', label: 'Date' },
        { key: 'plannedQty', label: 'Quantity' },
        { key: 'measure', label: 'Measure' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="orders"
      :row-link="(row) => `/make-and-trace/procurement/purchase-orders/${row.id}`"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
  <p v-else class="text-muted">Supplier not found.</p>
</template>
