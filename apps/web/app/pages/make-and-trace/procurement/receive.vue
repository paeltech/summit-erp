<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'shopfloor' })
const data = await api('/api/procurement')
const pendingTrips = computed(() => data.trips.filter((t) => t.status !== 'Received'))
const tripId = ref(pendingTrips.value[0]?.id || '')
const supplierLot = ref('')
const dispatchedLitres = ref(1000)
const measuredLitres = ref(1000)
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
        dispatchedLitres: dispatchedLitres.value,
        measuredLitres: measuredLitres.value,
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
  <UiCard class="p-6">
    <h1 class="text-xl font-medium">Receive delivery</h1>
    <p class="mt-1 text-sm text-muted">Capture weighbridge litres and supplier lot — posts GRN and QC hold.</p>
    <form class="mt-6 space-y-4" @submit.prevent="submit">
      <div class="space-y-2">
        <UiLabel for="trip">Inbound trip</UiLabel>
        <select id="trip" v-model="tripId" class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
          <option v-for="t in pendingTrips" :key="t.id" :value="t.id">{{ t.id }} · {{ t.vehicle }}</option>
        </select>
      </div>
      <div class="space-y-2">
        <UiLabel for="lot">Supplier lot</UiLabel>
        <UiInput id="lot" v-model="supplierLot" required />
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-2">
          <UiLabel for="disp">Dispatched litres</UiLabel>
          <UiInput id="disp" v-model.number="dispatchedLitres" type="number" min="1" required />
        </div>
        <div class="space-y-2">
          <UiLabel for="meas">Measured litres</UiLabel>
          <UiInput id="meas" v-model.number="measuredLitres" type="number" min="1" required />
        </div>
      </div>
      <div class="space-y-2">
        <UiLabel for="evidence">Evidence (filename)</UiLabel>
        <UiInput id="evidence" v-model="evidence" placeholder="weighbridge-slip.pdf" />
      </div>
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <p v-if="message" class="text-sm text-ink">{{ message }}</p>
      <UiButton type="submit" class="w-full" size="lg" :disabled="saving">{{ saving ? 'Posting…' : 'Post goods receipt' }}</UiButton>
    </form>
  </UiCard>
</template>