<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const route = useRoute()
const { data, error, refresh } = await useAsyncData(
  `lot-labels-${route.params.id}`,
  () => api(`/api/inventory/lots/${route.params.id}`),
)
</script>

<template>
  <div v-if="error" class="space-y-4">
    <p class="text-sm text-status-danger-fg">{{ error.message }}</p>
    <UiButton size="sm" variant="secondary" @click="refresh()">Retry</UiButton>
  </div>
  <div v-else-if="data" class="space-y-6">
    <DomainPageHeader
      :entity-label="data.lot.id"
      :title="data.lot.id"
      :subtitle="`${data.lot.product} · ${data.lot.bottles} bottles · WO ${data.lot.workOrderId}`"
    >
      <template #actions>
        <NuxtLink v-if="data.lot.productHref" :to="data.lot.productHref">
          <UiButton variant="outline">Product label</UiButton>
        </NuxtLink>
        <NuxtLink v-if="data.lot.workOrderHref" :to="data.lot.workOrderHref">
          <UiButton variant="outline">Work order</UiButton>
        </NuxtLink>
        <NuxtLink to="/make-and-trace/inventory"><UiButton variant="outline">Inventory</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <div class="grid gap-4 md:grid-cols-4">
      <UiCard class="p-4">
        <p class="text-xs text-muted">QC</p>
        <DomainStatusBadge :value="data.lot.qcStatus" />
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Available</p>
        <p class="font-medium">{{ data.lot.quantities.available }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Reserved</p>
        <p class="font-medium">{{ data.lot.quantities.reserved }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">SKU</p>
        <p class="font-medium">{{ data.lot.productSku || '—' }}</p>
      </UiCard>
    </div>

    <section class="space-y-3">
      <div>
        <h3 class="text-sm font-medium">Produced from (BOM consumption)</h3>
        <p class="text-xs text-muted">
          Materials used on {{ data.lot.workOrderId }}
          <span v-if="data.lot.definitionId"> · definition {{ data.lot.definitionId }}</span>
        </p>
      </div>
      <DomainDataTable
        v-if="data.producedFrom?.length"
        :columns="[
          { key: 'sku', label: 'SKU' },
          { key: 'product', label: 'Material' },
          { key: 'itemType', label: 'Type' },
          { key: 'plannedQty', label: 'Planned' },
          { key: 'actualQty', label: 'Actual' },
          { key: 'uom', label: 'UoM' },
          { key: 'onHandAvailable', label: 'On hand now' },
          { key: 'lotId', label: 'Input lot' },
        ]"
        :rows="data.producedFrom.map((m) => ({ ...m, actualQty: m.actualQty ?? '—', lotId: m.lotId || '—' }))"
      />
      <p v-else class="text-sm text-muted">No BOM inputs linked to this finished lot’s work order.</p>
    </section>

    <UiCard v-if="data.product?.barcode && data.labeling.skuLevelEnabled" class="p-4">
      <h3 class="mb-3 text-sm font-medium">Product SKU barcode</h3>
      <DomainBarcodeLabel
        :value="data.product.barcode"
        :symbology="data.labeling.barcodeSymbology"
        :caption="data.product.labelLine"
      />
    </UiCard>

    <div>
      <h3 class="mb-3 text-sm font-medium">Unit hierarchy QR codes</h3>
      <p class="mb-4 text-xs text-muted">
        Distinct QR for bottle, pack, and pallet — enable/disable levels under Admin → Configuration.
      </p>
      <div v-if="data.unitLabels.length" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <DomainQrLabel
          v-for="label in data.unitLabels"
          :key="label.id"
          :payload="label.qrPayload"
          :title="label.unitType"
          :caption="`${label.uniqueId} · ${label.labelLine}`"
        />
      </div>
      <p v-else class="text-sm text-muted">No unit QR samples for this lot (levels may be disabled).</p>
    </div>
  </div>
  <p v-else class="text-sm text-muted">Loading lot…</p>
</template>
