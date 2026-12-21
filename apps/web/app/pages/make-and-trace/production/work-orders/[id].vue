<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const route = useRoute()
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/production', { query: queryParams.value })
const wo = computed(() => data.workOrders.find((w) => w.id === route.params.id))
const definition = computed(() => data.definitions.find((d) => d.id === wo.value?.definitionId))
</script>

<template>
  <div v-if="wo" class="space-y-6">
    <DomainPageHeader :entity-label="wo.id" :title="wo.description || wo.id" :subtitle="`${wo.product} · ${wo.targetLitres} ${wo.measure || measureLabel(wo.uom) || 'litres'} target`">
      <template #actions>
        <NuxtLink to="/make-and-trace/production/execute"><UiButton>Execute</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>
    <div class="grid gap-4 md:grid-cols-4">
      <UiCard class="p-4">
        <p class="text-xs text-muted">Status</p>
        <DomainStatusBadge :value="wo.status" />
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Definition</p>
        <p class="font-medium">{{ definition?.id || wo.definitionId }} v{{ wo.definitionVersion }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Inputs / outputs</p>
        <p class="font-medium">{{ wo.inputCount }} · {{ wo.outputCount }}</p>
      </UiCard>
      <UiCard class="p-4">
        <p class="text-xs text-muted">Output bottles</p>
        <p class="font-medium">{{ wo.outputBottles ?? 0 }}</p>
      </UiCard>
    </div>
    <div class="grid gap-4 lg:grid-cols-2">
      <UiCard class="p-4">
        <h3 class="mb-3 text-sm font-medium">Material inputs</h3>
        <DomainDataTable
          v-if="wo.inputs?.length"
          :columns="[
            { key: 'product', label: 'Material' },
            { key: 'plannedQty', label: 'Planned' },
            { key: 'actualQty', label: 'Actual' },
            { key: 'uom', label: 'UoM' },
          ]"
          :rows="wo.inputs.map((i) => ({ ...i, actualQty: i.actualQty ?? '—' }))"
        />
        <p v-else class="text-sm text-muted">{{ wo.inputsSummary || 'No inputs recorded.' }}</p>
      </UiCard>
      <UiCard class="p-4">
        <h3 class="mb-3 text-sm font-medium">Finished outputs</h3>
        <DomainDataTable
          v-if="wo.outputs?.length"
          :columns="[
            { key: 'product', label: 'Product' },
            { key: 'plannedQty', label: 'Planned' },
            { key: 'actualQty', label: 'Actual' },
            { key: 'uom', label: 'UoM' },
          ]"
          :rows="wo.outputs.map((o) => ({ ...o, actualQty: o.actualQty ?? '—' }))"
        />
        <p v-else class="text-sm text-muted">{{ wo.outputsSummary || 'No outputs recorded.' }}</p>
      </UiCard>
    </div>
    <UiCard v-if="definition" class="p-4">
      <h3 class="mb-2 text-sm font-medium">Route</h3>
      <p class="text-sm text-muted">{{ definition.route.join(' → ') }}</p>
    </UiCard>
  </div>
  <p v-else class="text-muted">Work order not found.</p>
</template>
