<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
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
  <div class="space-y-4">
    <DomainPageHeader
      title="Receive delivery"
      subtitle="Shop-floor capture — weighbridge litres and supplier lot; posts GRN and QC hold."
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
            <UiLabel for="disp">Dispatched litres</UiLabel>
            <UiInput id="disp" v-model.number="dispatchedLitres" type="number" min="1" required class="h-10" />
          </div>
          <div class="space-y-1.5">
            <UiLabel for="meas">Measured litres</UiLabel>
            <UiInput id="meas" v-model.number="measuredLitres" type="number" min="1" required class="h-10" />
          </div>
        </div>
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
