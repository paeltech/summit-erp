<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/procurement', { query: queryParams.value })
const supplierId = ref(data.suppliers[0]?.id || '')
const productId = ref(data.suppliers.length ? data.purchaseOrders[0]?.productId || 'p-red' : 'p-red')
const plannedQty = ref(5000)
const selectedProduct = computed(() => (data.products || []).find((p) => p.id === productId.value))
const measure = computed(() => measureLabel(selectedProduct.value?.uom))
const error = ref('')
const saving = ref(false)

async function submit() {
  error.value = ''
  saving.value = true
  try {
    await api('/api/procurement/requisitions', {
      method: 'POST',
      body: {
        supplierId: supplierId.value,
        productId: productId.value,
        plannedQty: plannedQty.value,
        plannedLitres: plannedQty.value,
        idempotencyKey: `req-${Date.now()}`,
      },
    })
    await navigateTo('/make-and-trace/procurement/requisitions')
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Could not create requisition'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="New requisition" subtitle="Draft an intake request for wine, packaging, or ingredients." />
    <UiCard class="max-w-lg p-6">
      <form class="space-y-4" @submit.prevent="submit">
        <div class="space-y-2">
          <UiLabel for="supplier">Supplier</UiLabel>
          <select id="supplier" v-model="supplierId" class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
            <option v-for="s in data.suppliers" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </div>
        <div class="space-y-2">
          <UiLabel for="product">Product</UiLabel>
          <select id="product" v-model="productId" class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
            <option v-for="p in data.products || []" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
        </div>
        <div class="space-y-2">
          <UiLabel for="qty">Quantity</UiLabel>
          <UiInput id="qty" v-model.number="plannedQty" type="number" min="1" required />
          <p class="text-xs text-muted">Measure: {{ measure || '—' }}</p>
        </div>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
        <UiButton type="submit" :disabled="saving">{{ saving ? 'Saving…' : 'Create draft' }}</UiButton>
      </form>
    </UiCard>
  </div>
</template>