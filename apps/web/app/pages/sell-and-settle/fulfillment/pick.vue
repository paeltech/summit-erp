<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'shopfloor' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const data = await api('/api/fulfillment')

const salesOrderId = ref(data.salesOrders.find((so) => so.status === 'Approved')?.id || '')
const cases = ref(1)
const error = ref('')
const success = ref('')

async function submitPick() {
  error.value = ''
  success.value = ''
  try {
    await api('/api/fulfillment/pick', {
      method: 'POST',
      body: {
        salesOrderId: salesOrderId.value,
        cases: cases.value,
        idempotencyKey: `pick-${salesOrderId.value}-${Date.now()}`,
      },
    })
    success.value = 'Pick confirmed'
  } catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }; statusMessage?: string }
    error.value = err.data?.statusMessage || err.statusMessage || 'Pick failed'
  }
}
</script>

<template>
  <UiCard class="space-y-4 p-5">
    <h1 class="text-lg font-medium text-ink">Confirm pick</h1>
    <p class="text-sm text-muted">Reserve finished lot quantity from released, available stock only.</p>
    <div class="space-y-2">
      <UiLabel>Sales order</UiLabel>
      <select v-model="salesOrderId" class="h-11 w-full rounded-md border border-border px-3 text-base">
        <option v-for="so in data.salesOrders" :key="so.id" :value="so.id">{{ so.id }} — {{ so.account }}</option>
      </select>
    </div>
    <div class="space-y-2">
      <UiLabel>Cases</UiLabel>
      <UiInput v-model.number="cases" type="number" class="h-11 text-base" />
    </div>
    <p class="text-xs text-muted">Available lots: {{ data.availableLots.length }}</p>
    <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
    <p v-if="success" class="text-sm text-ink">{{ success }}</p>
    <UiButton size="lg" class="w-full" variant="gold" :disabled="!salesOrderId" @click="submitPick">Confirm pick</UiButton>
    <NuxtLink to="/sell-and-settle/fulfillment/dispatch" class="block text-center text-sm text-brand-gold">Continue to dispatch →</NuxtLink>
  </UiCard>
</template>