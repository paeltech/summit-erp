<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/procurement', { query: queryParams.value })
const pendingTrips = computed(() => data.trips.filter((t) => t.status !== 'Received'))
const tripId = ref(pendingTrips.value[0]?.id || '')
const supplierLot = ref('')
const dispatchedQty = ref(1000)
const measuredQty = ref(1000)
const selectedTrip = computed(() => pendingTrips.value.find((t) => t.id === tripId.value))
const measure = computed(() => measureLabel(selectedTrip.value?.uom))
const evidence = ref('')
const message = ref('')
const error = ref('')
const saving = ref(false)

async function submit() {
  error.value = ''
  message.value = ''
  saving.value = true
  try {
    const res = await api('/api/procurement/receive', {
      method: 'POST',
      body: {
        tripId: tripId.value,
        supplierLot: supplierLot.value,
        dispatchedQty: dispatchedQty.value,
        measuredQty: measuredQty.value,
        dispatchedLitres: dispatchedQty.value,
        measuredLitres: measuredQty.value,
        evidence: evidence.value || undefined,
        idempotencyKey: `recv-${tripId.value}-${Date.now()}`,
      },
    })
    message.value = `Posted ${res.receipt.id} · lot ${res.lot.id}`
    await navigateTo(`/make-and-trace/procurement/receipts/${res.receipt.id}`)
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Receive failed'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <DomainPageHeader
      title="Receive delivery"
      subtitle="Shop-floor capture — measured quantity, measure, and supplier lot; posts GRN and QC hold."
    />
    <UiCard class="max-w-xl p-4 md:p-5">
      <form class="space-y-3.5" @submit.prevent="submit">
        <div class="space-y-1.5">
          <UiLabel for="trip">Inbound trip</UiLabel>
          <select
            id="trip"
            v-model="tripId"
            class="summit-select h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
          >
            <option v-for="t in pendingTrips" :key="t.id" :value="t.id">{{ t.id }} · {{ t.vehicle }}</option>
          </select>
        </div>
        <div class="space-y-1.5">
          <UiLabel for="lot">Supplier lot</UiLabel>
          <UiInput id="lot" v-model="supplierLot" required class="h-10" />
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="space-y-1.5">
            <UiLabel for="disp">Dispatched quantity</UiLabel>
            <UiInput id="disp" v-model.number="dispatchedQty" type="number" min="1" required class="h-10" />
          </div>
          <div class="space-y-1.5">
            <UiLabel for="meas">Measured quantity</UiLabel>
            <UiInput id="meas" v-model.number="measuredQty" type="number" min="1" required class="h-10" />
          </div>
        </div>
        <p class="text-xs text-muted">Measure: {{ measure || '—' }}</p>
        <div class="space-y-1.5">
          <UiLabel for="evidence">Evidence (filename)</UiLabel>
          <UiInput id="evidence" v-model="evidence" placeholder="weighbridge-slip.pdf" class="h-10" />
        </div>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
        <p v-if="message" class="text-sm text-ink">{{ message }}</p>
        <UiButton type="submit" class="w-full sm:w-auto" size="lg" :disabled="saving">
          {{ saving ? 'Posting…' : 'Post goods receipt' }}
        </UiButton>
      </form>
    </UiCard>
  </div>
</template>
