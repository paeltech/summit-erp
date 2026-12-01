<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'shopfloor' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const data = await api('/api/fulfillment')

const salesOrderId = ref(data.salesOrders.find((so) => so.status === 'Picked')?.id || '')
const podSigned = ref(false)
const error = ref('')
const success = ref('')

async function submitDispatch() {
  error.value = ''
  success.value = ''
  try {
    const result = await api('/api/fulfillment/dispatch', {
      method: 'POST',
      body: {
        salesOrderId: salesOrderId.value,
        podSigned: podSigned.value,
        idempotencyKey: `dispatch-${salesOrderId.value}-${Date.now()}`,
      },
    })
    success.value = `Shipment ${result.shipment.id} — ${result.shipment.status}`
  } catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }; statusMessage?: string }
    error.value = err.data?.statusMessage || err.statusMessage || 'Dispatch failed'
  }
}
</script>

<template>
  <UiCard class="space-y-4 p-5">
    <h1 class="text-lg font-medium text-ink">Dispatch shipment</h1>
    <p class="text-sm text-muted">Post dispatch after pick; mark POD when signed at delivery.</p>
    <div class="space-y-2">
      <UiLabel>Picked order</UiLabel>
      <select v-model="salesOrderId" class="h-11 w-full rounded-md border border-border px-3 text-base">
        <option v-for="so in data.salesOrders" :key="so.id" :value="so.id">{{ so.id }} — {{ so.status }}</option>
      </select>
    </div>
    <label class="flex items-center gap-2 text-sm">
      <input v-model="podSigned" type="checkbox" class="rounded border-border" />
      POD signed (delivered)
    </label>
    <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
    <p v-if="success" class="text-sm text-ink">{{ success }}</p>
    <UiButton size="lg" class="w-full" variant="gold" :disabled="!salesOrderId" @click="submitDispatch">Post dispatch</UiButton>
  </UiCard>
</template>