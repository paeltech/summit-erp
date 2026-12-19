<script setup lang="ts">
definePageMeta({ layout: 'app' })
const api = useApiFetch()
const route = useRoute()
const { can } = useSession()
const { queryParams } = useWorkspaceFilters('make')
const { data, error, refresh } = await useAsyncData(
  `product-label-${route.params.id}`,
  () => api(`/api/products/${route.params.id}`, { query: queryParams.value }),
  { watch: [queryParams] },
)

const canWrite = computed(() => can('inventory.transfer') || can('admin.*'))
const editOpen = ref(false)
const saving = ref(false)
const saveError = ref('')
const edit = reactive({
  brand: '',
  vintage: '',
  origin: '',
  abv: '',
})

function openEdit() {
  if (!data.value) return
  edit.brand = data.value.product.brand || ''
  edit.vintage = data.value.product.vintage || ''
  edit.origin = data.value.product.origin || ''
  edit.abv = data.value.product.abv != null ? String(data.value.product.abv) : ''
  saveError.value = ''
  editOpen.value = true
}

async function saveWineAttrs() {
  if (!data.value || !canWrite.value) return
  saving.value = true
  saveError.value = ''
  try {
    await api(`/api/entities/products/${data.value.product.id}`, {
      method: 'PUT',
      body: {
        brand: edit.brand,
        vintage: edit.vintage,
        origin: edit.origin,
        abv: Number(edit.abv),
      },
    })
    editOpen.value = false
    await refresh()
  } catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }; message?: string }
    saveError.value = err?.data?.statusMessage || err?.message || 'Save failed'
  } finally {
    saving.value = false
  }
}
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
        <UiButton v-if="canWrite" size="sm" @click="openEdit">Edit wine attrs</UiButton>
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
      <UiCard class="p-4">
        <p class="text-xs text-muted">Brand</p>
        <p class="font-medium" data-testid="product-brand">{{ data.product.brand || '—' }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Vintage</p>
        <p class="font-medium" data-testid="product-vintage">{{ data.product.vintage || '—' }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Origin</p>
        <p class="font-medium" data-testid="product-origin">{{ data.product.origin || '—' }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">ABV</p>
        <p class="font-medium" data-testid="product-abv">{{ data.product.abv ?? '—' }}</p>
      </UiCard>
    </div>

    <UiDialog v-model:open="editOpen" title="Edit wine attrs" description="Update brand, vintage, origin, and ABV on the ERP product master.">
      <UiForm data-testid="product-wine-edit-form" class="space-y-3" @submit="saveWineAttrs">
        <UiFormField>
          <UiLabel for="edit-brand">Brand</UiLabel>
          <UiInput id="edit-brand" v-model="edit.brand" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="edit-vintage">Vintage</UiLabel>
          <UiInput id="edit-vintage" v-model="edit.vintage" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="edit-origin">Origin</UiLabel>
          <UiInput id="edit-origin" v-model="edit.origin" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="edit-abv">ABV</UiLabel>
          <UiInput id="edit-abv" v-model="edit.abv" type="number" />
        </UiFormField>
        <p v-if="saveError" class="text-xs text-status-danger-fg">{{ saveError }}</p>
        <div class="flex justify-end gap-2">
          <UiButton type="button" variant="ghost" size="sm" @click="editOpen = false">Cancel</UiButton>
          <UiButton type="submit" size="sm" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</UiButton>
        </div>
      </UiForm>
    </UiDialog>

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
          { key: 'date', label: 'Date' },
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
