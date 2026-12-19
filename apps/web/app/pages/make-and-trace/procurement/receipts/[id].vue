<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const route = useRoute()
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/procurement', { query: queryParams.value })
const receipt = computed(() => data.receipts.find((r) => r.id === route.params.id))
const trip = computed(() => data.trips.find((t) => t.id === receipt.value?.tripId))
const measure = computed(() => measureLabel(receipt.value?.uom || trip.value?.uom))
const measuredQty = computed(() => receipt.value?.measuredQty ?? receipt.value?.measuredLitres ?? 0)
const varianceQty = computed(() => receipt.value?.varianceQty ?? receipt.value?.varianceLitres ?? 0)
</script>

<template>
  <div v-if="receipt" class="space-y-6">
    <DomainPageHeader :title="receipt.id" :subtitle="`Incoming lot ${receipt.incomingLotId}`">
      <template #actions>
        <NuxtLink :to="`/make-and-trace/traceability?q=${receipt.incomingLotId}`">
          <UiButton variant="outline">Trace lot</UiButton>
        </NuxtLink>
      </template>
    </DomainPageHeader>
    <div class="grid gap-4 md:grid-cols-4">
      <UiCard class="p-4">
        <p class="text-xs text-muted">Supplier lot</p>
        <p class="font-medium">{{ receipt.supplierLot }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Measured</p>
        <p class="font-medium">{{ measuredQty }} {{ measure }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Variance</p>
        <p class="font-medium" :class="varianceQty !== 0 ? 'text-destructive' : ''">{{ varianceQty }} {{ measure }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Trip</p>
        <p class="font-medium">{{ trip?.id || receipt.tripId }}</p>
      </UiCard>
    </div>
    <DomainPrintEvidence
      :title="`Goods receipt ${receipt.id}`"
      :record-id="receipt.incomingLotId"
      :lines="[
        { label: 'Supplier lot', value: receipt.supplierLot },
        { label: 'Measured', value: `${measuredQty} ${measure}` },
        { label: 'Variance', value: `${varianceQty} ${measure}` },
        { label: 'Evidence file', value: receipt.evidence || '—' },
        { label: 'Posted', value: formatDate(receipt.date || receipt.postedAt) },
        { label: 'Trip', value: trip?.id || receipt.tripId },
      ]"
    />
  </div>
  <DomainEmptyState
    v-else
    title="Receipt not found"
    description="This GRN is not in the current demo seed. Open the receipts list to pick a posted document."
    action-label="Back to receipts"
    action-to="/make-and-trace/procurement/receipts"
  />
</template>