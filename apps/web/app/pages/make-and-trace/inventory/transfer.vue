<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { queryParams } = useWorkspaceFilters('make')
const inventory = await api('/api/inventory', { query: queryParams.value })
const eligibleLots = computed(() => inventory.stock.filter((l) => ['Released', 'Partially Released'].includes(l.qcStatus)))
const lotId = ref(eligibleLots.value[0]?.id || inventory.stock[0]?.id || '')
const tankId = ref(inventory.tanks[0]?.id || '')
const quantity = ref(500)
const selectedLot = computed(() => inventory.stock.find((l) => l.id === lotId.value))
const measure = computed(() => measureLabel(selectedLot.value?.uom))
const quantityLabel = computed(() => (measure.value === 'litres' ? 'Litres' : 'Quantity'))
const error = ref('')
const saving = ref(false)
const gateOpen = ref(false)

function isOpsGate(error: unknown) {
  const err = error as { statusCode?: number; data?: { code?: string; data?: { code?: string } }; message?: string }
  return err.statusCode === 409 || err.statusCode === 423 || err.data?.code === 'block_ops' || err.data?.data?.code === 'block_ops' || /close day|block_ops|prior/i.test(err.message || '')
}

async function submit() {
  error.value = ''
  saving.value = true
  try {
    await api('/api/inventory/transfer', {
      method: 'POST',
      body: {
        lotId: lotId.value,
        tankId: tankId.value,
        litres: quantity.value,
        idempotencyKey: `xfer-${Date.now()}`,
      },
    })
    await navigateTo('/make-and-trace/inventory')
  } catch (e: unknown) {
    if (isOpsGate(e)) gateOpen.value = true
    error.value = e instanceof Error ? e.message : 'Transfer blocked'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Tank transfer" subtitle="Move released bulk from incoming lot to a production tank." />
    <UiCard class="max-w-lg p-6">
      <form class="space-y-4" @submit.prevent="submit">
        <div class="space-y-2">
          <UiLabel for="lot">Incoming lot</UiLabel>
          <select id="lot" v-model="lotId" class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
            <option v-for="l in inventory.stock" :key="l.id" :value="l.id">{{ l.id }} · {{ l.product }} ({{ l.available }} {{ measureLabel(l.uom) }} avail)</option>
          </select>
        </div>
        <div class="space-y-2">
          <UiLabel for="tank">Destination tank</UiLabel>
          <select id="tank" v-model="tankId" class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
            <option v-for="t in inventory.tanks" :key="t.id" :value="t.id">{{ t.name }} ({{ t.headroomL }} L headroom)</option>
          </select>
        </div>
        <div class="space-y-2">
          <UiLabel for="qty">{{ quantityLabel }}</UiLabel>
          <UiInput id="qty" v-model.number="quantity" type="number" min="1" required />
          <p v-if="measure && measure !== 'litres'" class="text-xs text-muted">Measure: {{ measure }}</p>
        </div>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
        <UiButton type="submit" :disabled="saving">{{ saving ? 'Transferring…' : 'Post transfer' }}</UiButton>
      </form>
    </UiCard>
    <UiDialog v-model:open="gateOpen" title="Close day required" description="The prior close unit is incomplete. Close the day or ask a manager to waive.">
      <div class="flex gap-2">
        <NuxtLink to="/day-close"><UiButton>Close day</UiButton></NuxtLink>
        <UiButton variant="outline" @click="gateOpen = false">Request waive</UiButton>
      </div>
    </UiDialog>
  </div>
</template>