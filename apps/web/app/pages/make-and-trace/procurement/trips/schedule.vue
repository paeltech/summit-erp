<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const route = useRoute()
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/procurement', { query: queryParams.value })
const openPos = computed(() => data.purchaseOrders.filter((p) => p.status !== 'Closed'))
const requestedPo = typeof route.query.po === 'string' ? route.query.po : ''
const purchaseOrderId = ref(
  openPos.value.some((po) => po.id === requestedPo) ? requestedPo : openPos.value[0]?.id || '',
)
const vehicle = ref('T 000 ABC')
const driver = ref('')
const plannedQty = ref(1000)
const selectedPo = computed(() => openPos.value.find((po) => po.id === purchaseOrderId.value))
const measure = computed(() => measureLabel(selectedPo.value?.uom))
const eta = ref(new Date(Date.now() + 86400000).toISOString().slice(0, 16))
const error = ref('')
const saving = ref(false)

async function submit() {
  error.value = ''
  saving.value = true
  try {
    await api('/api/procurement/trips', {
      method: 'POST',
      body: {
        purchaseOrderId: purchaseOrderId.value,
        vehicle: vehicle.value,
        driver: driver.value,
        plannedQty: plannedQty.value,
        plannedLitres: plannedQty.value,
        eta: new Date(eta.value).toISOString(),
        idempotencyKey: `trip-${Date.now()}`,
      },
    })
    await navigateTo('/make-and-trace/procurement/trips')
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Could not schedule trip'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Schedule inbound trip" subtitle="Link an inbound movement to an open purchase order." />
    <UiCard class="max-w-lg p-6">
      <form class="space-y-4" @submit.prevent="submit">
        <div class="space-y-2">
          <UiLabel for="po">Purchase order</UiLabel>
          <select id="po" v-model="purchaseOrderId" class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
            <option v-for="po in openPos" :key="po.id" :value="po.id">{{ po.id }} · {{ po.product }}</option>
          </select>
        </div>
        <div class="space-y-2">
          <UiLabel for="vehicle">Vehicle</UiLabel>
          <UiInput id="vehicle" v-model="vehicle" required />
        </div>
        <div class="space-y-2">
          <UiLabel for="driver">Driver</UiLabel>
          <UiInput id="driver" v-model="driver" required />
        </div>
        <div class="space-y-2">
          <UiLabel for="qty">Quantity</UiLabel>
          <UiInput id="qty" v-model.number="plannedQty" type="number" min="1" required />
          <p class="text-xs text-muted">Measure: {{ measure || '—' }}</p>
        </div>
        <div class="space-y-2">
          <UiLabel for="eta">ETA</UiLabel>
          <UiInput id="eta" v-model="eta" type="datetime-local" required />
        </div>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
        <UiButton type="submit" :disabled="saving">{{ saving ? 'Scheduling…' : 'Schedule trip' }}</UiButton>
      </form>
    </UiCard>
  </div>
</template>