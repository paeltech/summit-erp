<script setup lang="ts">
definePageMeta({ layout: 'app' })
const route = useRoute()
const data = await $fetch('/api/procurement')
const po = computed(() => data.purchaseOrders.find((p) => p.id === route.params.id))
const trips = computed(() => data.trips.filter((t) => t.purchaseOrderId === route.params.id))
const supplier = computed(() => data.suppliers.find((s) => s.id === po.value?.supplierId))
</script>

<template>
  <div v-if="po" class="space-y-6">
    <DomainPageHeader
      :entity-label="po.id"
      :title="po.id"
      :subtitle="`${po.product} · ${po.plannedQty} ${po.uom} planned${po.lineCount > 1 ? ` · ${po.lineCount} lines` : ''}`"
    >
      <template #actions>
        <NuxtLink :to="`/make-and-trace/procurement/suppliers/${po.supplierId}`">
          <UiButton variant="outline">Supplier</UiButton>
        </NuxtLink>
        <NuxtLink to="/make-and-trace/procurement/trips/schedule">
          <UiButton>Schedule trip</UiButton>
        </NuxtLink>
      </template>
    </DomainPageHeader>
    <div class="grid gap-4 md:grid-cols-3">
      <UiCard class="p-4">
        <p class="text-xs text-muted">Supplier</p>
        <p class="font-medium">{{ supplier?.name || po.supplier }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Status</p>
        <DomainStatusBadge :value="po.status" />
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Terms</p>
        <p class="font-medium">{{ supplier?.terms || '—' }}</p>
      </UiCard>
    </div>
    <UiCard class="p-4">
      <h3 class="mb-3 text-sm font-medium">Order lines</h3>
      <DomainDataTable
        :columns="[
          { key: 'product', label: 'Material' },
          { key: 'category', label: 'Category' },
          { key: 'plannedQty', label: 'Qty' },
          { key: 'uom', label: 'UoM' },
          { key: 'unitCost', label: 'Unit cost' },
        ]"
        :rows="po.lines"
      />
    </UiCard>
    <UiCard class="p-4">
      <h3 class="mb-3 text-sm font-medium">Inbound trips</h3>
      <DomainDataTable
        :columns="[
          { key: 'id', label: 'Trip' },
          { key: 'vehicle', label: 'Vehicle' },
          { key: 'driver', label: 'Driver' },
          { key: 'eta', label: 'ETA' },
          { key: 'status', label: 'Status' },
        ]"
        :rows="trips"
      >
        <template #cell-status="{ row }">
          <DomainStatusBadge :value="String(row.status)" />
        </template>
      </DomainDataTable>
    </UiCard>
  </div>
  <p v-else class="text-muted">Purchase order not found.</p>
</template>
