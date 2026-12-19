<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { can } = useSession()
const { queryParams } = useWorkspaceFilters('make')
const { data, refresh } = await useAsyncData(
  () => `procurement-trips-${queryParams.value.range}`,
  () => api('/api/procurement', { query: queryParams.value }),
  { watch: [queryParams] },
)
const tripRows = computed(() =>
  (data.value?.trips || []).map((row) =>
    withMeasure({
      ...row,
      plannedQty: row.plannedQty ?? row.plannedLitres ?? 0,
      date: row.date || row.eta || '',
    }),
  ),
)

const receiveOpen = ref(false)
const rescheduleOpen = ref(false)
const activeTrip = ref<(typeof tripRows.value)[number] | null>(null)
const supplierLot = ref('')
const dispatchedQty = ref(1000)
const measuredQty = ref(1000)
const evidence = ref('')
const rescheduleEta = ref('')
const rescheduleVehicle = ref('')
const rescheduleDriver = ref('')
const error = ref('')
const saving = ref(false)
const measure = computed(() => measureLabel(activeTrip.value?.uom))

function canReceive(status: string) {
  return status !== 'Received'
}
function canReschedule(status: string) {
  return status === 'Scheduled'
}

function openReceive(row: (typeof tripRows.value)[number]) {
  activeTrip.value = row
  supplierLot.value = ''
  dispatchedQty.value = Number(row.plannedQty || 1000)
  measuredQty.value = Number(row.plannedQty || 1000)
  evidence.value = ''
  error.value = ''
  receiveOpen.value = true
}

function openReschedule(row: (typeof tripRows.value)[number]) {
  activeTrip.value = row
  rescheduleVehicle.value = String(row.vehicle || '')
  rescheduleDriver.value = String(row.driver || '')
  rescheduleEta.value = String(row.eta || '').slice(0, 16)
  error.value = ''
  rescheduleOpen.value = true
}

async function submitReceive() {
  if (!activeTrip.value) return
  error.value = ''
  saving.value = true
  try {
    const res = await api('/api/procurement/receive', {
      method: 'POST',
      body: {
        tripId: activeTrip.value.id,
        supplierLot: supplierLot.value,
        dispatchedQty: dispatchedQty.value,
        measuredQty: measuredQty.value,
        dispatchedLitres: dispatchedQty.value,
        measuredLitres: measuredQty.value,
        evidence: evidence.value || undefined,
        idempotencyKey: `recv-${activeTrip.value.id}-${Date.now()}`,
      },
    })
    receiveOpen.value = false
    await navigateTo(`/make-and-trace/procurement/receipts/${res.receipt.id}`)
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Receive failed'
  } finally {
    saving.value = false
  }
}

async function submitReschedule() {
  if (!activeTrip.value) return
  error.value = ''
  saving.value = true
  try {
    await api('/api/procurement/trips/reschedule', {
      method: 'POST',
      body: {
        tripId: activeTrip.value.id,
        eta: new Date(rescheduleEta.value).toISOString(),
        vehicle: rescheduleVehicle.value,
        driver: rescheduleDriver.value,
        idempotencyKey: `trip-resched-${activeTrip.value.id}-${Date.now()}`,
      },
    })
    rescheduleOpen.value = false
    await refresh()
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Could not reschedule trip'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Inbound trips" subtitle="Scheduled tanker movements tied to open POs.">
      <template #actions>
        <NuxtLink to="/make-and-trace/procurement/trips/schedule">
          <UiButton>Schedule trip</UiButton>
        </NuxtLink>
      </template>
    </DomainPageHeader>
    <DomainDataTable
      :columns="[
        { key: 'id', label: 'Trip' },
        { key: 'supplier', label: 'Supplier' },
        { key: 'vehicle', label: 'Vehicle' },
        { key: 'driver', label: 'Driver' },
        { key: 'date', label: 'Date' },
        { key: 'plannedQty', label: 'Quantity' },
        { key: 'measure', label: 'Measure' },
        { key: 'status', label: 'Status' },
        { key: 'actions', label: 'Actions', sortable: false, searchable: false },
      ]"
      :rows="tripRows"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
      <template #cell-actions="{ row }">
        <div class="flex flex-wrap gap-2" :data-testid="`trip-row-${row.id}`">
          <UiButton
            v-if="canReceive(String(row.status)) && can('receiving.post')"
            size="sm"
            :data-testid="`trip-receive-${row.id}`"
            @click="openReceive(row)"
          >
            Receive
          </UiButton>
          <UiButton
            v-if="canReschedule(String(row.status)) && can('procurement.write')"
            size="sm"
            variant="outline"
            :data-testid="`trip-reschedule-${row.id}`"
            @click="openReschedule(row)"
          >
            Reschedule
          </UiButton>
        </div>
      </template>
    </DomainDataTable>

    <UiDialog v-model:open="receiveOpen" title="Receive delivery" description="Measured quantity, measure, and supplier lot. Posts a GRN and QC hold.">
      <form class="space-y-3" @submit.prevent="submitReceive">
        <p class="text-sm text-muted">Trip {{ activeTrip?.id }} · {{ activeTrip?.vehicle }}</p>
        <UiFormField>
          <UiLabel for="lot">Supplier lot</UiLabel>
          <UiInput id="lot" v-model="supplierLot" required />
        </UiFormField>
        <div class="grid gap-3 sm:grid-cols-2">
          <UiFormField>
            <UiLabel for="disp">Dispatched quantity</UiLabel>
            <UiInput id="disp" v-model.number="dispatchedQty" type="number" min="1" required />
          </UiFormField>
          <UiFormField>
            <UiLabel for="meas">Measured quantity</UiLabel>
            <UiInput id="meas" v-model.number="measuredQty" type="number" min="1" required />
          </UiFormField>
        </div>
        <p class="text-xs text-muted">Measure: {{ measure || '—' }}</p>
        <UiFormField>
          <UiLabel for="evidence">Evidence (filename)</UiLabel>
          <UiInput id="evidence" v-model="evidence" placeholder="weighbridge-slip.pdf" />
        </UiFormField>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
        <UiButton type="submit" :disabled="saving">{{ saving ? 'Posting…' : 'Post goods receipt' }}</UiButton>
      </form>
    </UiDialog>

    <UiDialog v-model:open="rescheduleOpen" title="Reschedule trip" description="Update ETA, vehicle, or driver for a scheduled inbound trip.">
      <form class="space-y-3" @submit.prevent="submitReschedule">
        <p class="text-sm text-muted">Trip {{ activeTrip?.id }}</p>
        <UiFormField>
          <UiLabel for="resched-vehicle">Vehicle</UiLabel>
          <UiInput id="resched-vehicle" v-model="rescheduleVehicle" required />
        </UiFormField>
        <UiFormField>
          <UiLabel for="resched-driver">Driver</UiLabel>
          <UiInput id="resched-driver" v-model="rescheduleDriver" required />
        </UiFormField>
        <UiFormField>
          <UiLabel for="resched-eta">ETA</UiLabel>
          <UiInput id="resched-eta" v-model="rescheduleEta" type="datetime-local" required />
        </UiFormField>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
        <UiButton type="submit" :disabled="saving">{{ saving ? 'Saving…' : 'Save schedule' }}</UiButton>
      </form>
    </UiDialog>
  </div>
</template>
