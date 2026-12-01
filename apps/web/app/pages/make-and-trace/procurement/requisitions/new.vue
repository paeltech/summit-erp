<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const data = await api('/api/procurement')
const supplierId = ref(data.suppliers[0]?.id || '')
const productId = ref(data.suppliers.length ? data.purchaseOrders[0]?.productId || 'p-red' : 'p-red')
const plannedLitres = ref(5000)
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
        plannedLitres: plannedLitres.value,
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
    <DomainPageHeader title="New requisition" subtitle="Draft a bulk intake request." />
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
            <option value="p-red">Summit Reserve Wine – Red Blend</option>
            <option value="p-white">Summit White Joy</option>
            <option value="p-juice">Summit Mango Juice</option>
          </select>
        </div>
        <div class="space-y-2">
          <UiLabel for="litres">Planned litres</UiLabel>
          <UiInput id="litres" v-model.number="plannedLitres" type="number" min="1" required />
        </div>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
        <UiButton type="submit" :disabled="saving">{{ saving ? 'Saving…' : 'Create draft' }}</UiButton>
      </form>
    </UiCard>
  </div>
</template>