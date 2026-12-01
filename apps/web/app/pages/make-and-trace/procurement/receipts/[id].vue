<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const route = useRoute()
const data = await api('/api/procurement')
const receipt = computed(() => data.receipts.find((r) => r.id === route.params.id))
const trip = computed(() => data.trips.find((t) => t.id === receipt.value?.tripId))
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
        <p class="font-medium">{{ receipt.measuredLitres }} L</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Variance</p>
        <p class="font-medium" :class="receipt.varianceLitres !== 0 ? 'text-destructive' : ''">{{ receipt.varianceLitres }} L</p>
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
        { label: 'Measured', value: `${receipt.measuredLitres} L` },
        { label: 'Variance', value: `${receipt.varianceLitres} L` },
        { label: 'Evidence file', value: receipt.evidence || '—' },
        { label: 'Posted', value: receipt.postedAt },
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