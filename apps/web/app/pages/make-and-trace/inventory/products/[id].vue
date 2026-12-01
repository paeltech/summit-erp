<script setup lang="ts">
definePageMeta({ layout: 'app' })
const route = useRoute()
const { data, error, refresh } = await useAsyncData(
  `product-label-${route.params.id}`,
  () => $fetch(`/api/products/${route.params.id}`),
)
</script>

<template>
  <div v-if="error" class="space-y-4">
    <p class="text-sm text-status-danger-fg">{{ error.message }}</p>
    <UiButton size="sm" variant="secondary" @click="refresh()">Retry</UiButton>
  </div>
  <div v-else-if="data" class="space-y-6">
    <DomainPageHeader
      :entity-label="data.product.sku"
      :title="data.product.name"
      :subtitle="data.product.labelLine"
    >
      <template #actions>
        <NuxtLink to="/make-and-trace/inventory/products"><UiButton variant="outline">All products</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <div class="grid gap-4 md:grid-cols-3">
      <UiCard class="p-4">
        <p class="text-xs text-muted">SKU</p>
        <p class="font-medium">{{ data.product.sku }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Category</p>
        <p class="font-medium">{{ data.product.categoryLabel }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Item type</p>
        <p class="font-medium">{{ data.product.itemType }}</p>
      </UiCard>
    </div>

    <UiCard v-if="data.labeling.barcodeEnabled && data.labeling.skuLevelEnabled && data.product.barcode" class="p-4">
      <h3 class="mb-3 text-sm font-medium">SKU barcode</h3>
      <DomainBarcodeLabel
        :value="data.product.barcode"
        :symbology="data.labeling.barcodeSymbology"
        :caption="data.product.labelLine"
      />
    </UiCard>
    <p v-else class="text-sm text-muted">
      SKU barcodes are disabled in
      <NuxtLink to="/admin/configuration" class="text-brand-gold hover:underline">Admin → Configuration</NuxtLink>.
    </p>

    <UiCard v-if="data.unitLabels.length" class="p-4">
      <h3 class="mb-3 text-sm font-medium">Unit QR samples (bottle / pack / pallet)</h3>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <DomainQrLabel
          v-for="label in data.unitLabels"
          :key="label.id"
          :payload="label.qrPayload"
          :title="label.unitType"
          :caption="label.labelLine"
        />
      </div>
    </UiCard>

    <UiCard v-if="data.finishedLots.length" class="p-4">
      <h3 class="mb-3 text-sm font-medium">Finished lots</h3>
      <DomainDataTable
        :columns="[
          { key: 'id', label: 'Lot' },
          { key: 'bottles', label: 'Bottles' },
          { key: 'available', label: 'Available' },
          { key: 'qcStatus', label: 'QC' },
        ]"
        :rows="data.finishedLots"
        :row-link="(row) => String(row.href)"
      >
        <template #cell-qcStatus="{ row }">
          <DomainStatusBadge :value="String(row.qcStatus)" />
        </template>
      </DomainDataTable>
    </UiCard>
  </div>
  <p v-else class="text-sm text-muted">Loading product…</p>
</template>
