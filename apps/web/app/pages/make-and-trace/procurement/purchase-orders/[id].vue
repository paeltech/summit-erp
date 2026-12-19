<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const route = useRoute()
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/procurement', { query: queryParams.value })
const po = computed(() => data.purchaseOrders.find((p) => p.id === route.params.id))
const trips = computed(() => data.trips.filter((t) => t.purchaseOrderId === route.params.id))
const lineRows = computed(() => (po.value?.lines || []).map((line) => withMeasure(line)))
const supplier = computed(() => data.suppliers.find((s) => s.id === po.value?.supplierId))
const localStatus = ref('')

watch(
  po,
  (p) => {
    localStatus.value = p?.status || ''
  },
  { immediate: true },
)

function onTransitioned(payload: { to: string }) {
  localStatus.value = payload.to
  if (po.value) po.value.status = payload.to
}
</script>

<template>
  <div v-if="po" class="space-y-5">
    <DomainPageHeader
      :entity-label="po.id"
      :title="po.id"
      :subtitle="`${po.product} · ${po.plannedQty} ${measureLabel(po.uom)} planned${po.lineCount > 1 ? ` · ${po.lineCount} lines` : ''}`"
    >
      <template #actions>
        <DomainWorkflowActions
          machine="purchaseOrder"
          :record-id="po.id"
          @transitioned="onTransitioned"
        />
        <NuxtLink :to="`/make-and-trace/procurement/suppliers/${po.supplierId}`">
          <UiButton variant="outline" size="sm">Supplier</UiButton>
        </NuxtLink>
        <NuxtLink to="/make-and-trace/procurement/trips/schedule">
          <UiButton size="sm">Schedule trip</UiButton>
        </NuxtLink>
      </template>
    </DomainPageHeader>
    <div class="grid gap-3 md:grid-cols-3">
      <div class="rounded-lg border border-border bg-surface p-4">
        <p class="text-xs text-muted">Supplier</p>
        <p class="font-medium">{{ supplier?.name || po.supplier }}</p>
      </div>
      <div class="rounded-lg border border-border bg-surface p-4">
        <p class="text-xs text-muted">Status</p>
        <DomainStatusBadge :value="localStatus || po.status" />
      </div>
      <div class="rounded-lg border border-border bg-surface p-4">
        <p class="text-xs text-muted">Terms</p>
        <p class="font-medium">{{ supplier?.terms || '—' }}</p>
      </div>
    </div>
    <DomainLineagePanel source-type="PurchaseOrder" :source-id="po.id" title="PO event lineage" />
    <UiCard class="p-4">
      <h3 class="mb-3 text-sm font-medium">Order lines</h3>
      <DomainDataTable
        :columns="[
          { key: 'product', label: 'Material' },
          { key: 'category', label: 'Category' },
          { key: 'plannedQty', label: 'Quantity' },
          { key: 'measure', label: 'Measure' },
          { key: 'unitCost', label: 'Unit cost' },
        ]"
        :rows="lineRows"
      />
    </UiCard>
    <UiCard class="p-4">
      <h3 class="mb-3 text-sm font-medium">Inbound trips</h3>
      <DomainDataTable
        :columns="[
          { key: 'id', label: 'Trip' },
          { key: 'date', label: 'Date' },
          { key: 'vehicle', label: 'Vehicle' },
          { key: 'driver', label: 'Driver' },
          { key: 'eta', label: 'ETA' },
          { key: 'status', label: 'Status' },
        ]"
        :rows="trips.map((row) => ({ ...row, date: row.date || row.eta || '' }))"
      >
        <template #cell-status="{ row }">
          <DomainStatusBadge :value="String(row.status)" />
        </template>
      </DomainDataTable>
    </UiCard>
  </div>
  <p v-else class="text-muted">Purchase order not found.</p>
</template>
