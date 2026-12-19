<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const { queryParams } = useWorkspaceFilters('sell')
const data = await api('/api/fulfillment', { query: queryParams.value })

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
  <div class="space-y-4">
    <DomainPageHeader
      title="Confirm pick"
      subtitle="Shop-floor capture — reserve finished lot quantity from released, available stock only."
    >
      <template #actions>
        <NuxtLink to="/sell-and-settle/fulfillment/dispatch">
          <UiButton size="sm" variant="outline">Continue to dispatch</UiButton>
        </NuxtLink>
      </template>
    </DomainPageHeader>
    <UiCard class="max-w-xl space-y-3.5 p-4 md:p-5">
      <div class="space-y-1.5">
        <UiLabel>Sales order</UiLabel>
        <select
          v-model="salesOrderId"
          class="summit-select h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
        >
          <option v-for="so in data.salesOrders" :key="so.id" :value="so.id">{{ so.id }} — {{ so.account }}</option>
        </select>
      </div>
      <div class="space-y-1.5">
        <UiLabel>Cases</UiLabel>
        <UiInput v-model.number="cases" type="number" class="h-10" />
      </div>
      <p class="text-xs text-muted">Available lots: {{ data.availableLots.length }}</p>
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <p v-if="success" class="text-sm text-ink">{{ success }}</p>
      <UiButton
        size="lg"
        class="w-full sm:w-auto"
        variant="gold"
        :disabled="!salesOrderId"
        @click="submitPick"
      >
        Confirm pick
      </UiButton>
    </UiCard>
  </div>
</template>
