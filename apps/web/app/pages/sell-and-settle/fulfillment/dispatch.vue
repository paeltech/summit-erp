<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const { queryParams } = useWorkspaceFilters('sell')
const data = await api('/api/fulfillment', { query: queryParams.value })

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
  <div class="space-y-4">
    <DomainPageHeader
      title="Dispatch shipment"
      subtitle="Shop-floor capture — post dispatch after pick; mark POD when signed at delivery."
    >
      <template #actions>
        <NuxtLink to="/sell-and-settle/fulfillment/pick">
          <UiButton size="sm" variant="outline">Back to pick</UiButton>
        </NuxtLink>
      </template>
    </DomainPageHeader>
    <UiCard class="max-w-xl space-y-3.5 p-4 md:p-5">
      <div class="space-y-1.5">
        <UiLabel>Picked order</UiLabel>
        <select
          v-model="salesOrderId"
          class="summit-select h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
        >
          <option v-for="so in data.salesOrders" :key="so.id" :value="so.id">{{ so.id }} — {{ so.status }}</option>
        </select>
      </div>
      <label class="flex items-center gap-2 text-sm">
        <input v-model="podSigned" type="checkbox" class="rounded border-border" />
        POD signed (delivered)
      </label>
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <p v-if="success" class="text-sm text-ink">{{ success }}</p>
      <UiButton
        size="lg"
        class="w-full sm:w-auto"
        variant="gold"
        :disabled="!salesOrderId"
        @click="submitDispatch"
      >
        Post dispatch
      </UiButton>
    </UiCard>
  </div>
</template>
