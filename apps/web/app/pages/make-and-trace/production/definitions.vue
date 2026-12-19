<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/production', { query: queryParams.value })
const selectedId = ref(data.definitions[0]?.id || '')
const selected = computed(() => data.definitions.find((d) => d.id === selectedId.value) || data.definitions[0])
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Work definitions"
      subtitle="Multi-input BOMs and multi-output yields (primary + co-products) with approved routes."
    />
    <DomainDataTable
      :columns="[
        { key: 'id', label: 'Definition' },
        { key: 'product', label: 'Primary product' },
        { key: 'inputCount', label: 'Inputs' },
        { key: 'outputCount', label: 'Outputs' },
        { key: 'version', label: 'Version' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="data.definitions"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>

    <div class="flex flex-wrap items-center gap-3">
      <label class="text-sm text-muted" for="wd-select">Inspect BOM</label>
      <select
        id="wd-select"
        v-model="selectedId"
        class="rounded-md border border-border bg-background px-3 py-1.5 text-sm"
      >
        <option v-for="d in data.definitions" :key="d.id" :value="d.id">
          {{ d.id }} · {{ d.product }}
        </option>
      </select>
    </div>

    <template v-if="selected">
      <div class="grid gap-4 lg:grid-cols-2">
        <UiCard class="p-4">
          <h3 class="mb-3 text-sm font-medium">Inputs (raw materials &amp; packaging)</h3>
          <DomainDataTable
            :columns="[
              { key: 'product', label: 'Material' },
              { key: 'qtyPerOutput', label: 'Qty / output' },
              { key: 'uom', label: 'UoM' },
              { key: 'unitCost', label: 'Unit cost (TZS)' },
            ]"
            :rows="selected.inputsDetail"
          />
          <p class="mt-2 text-xs text-muted">{{ selected.inputsSummary }}</p>
        </UiCard>
        <UiCard class="p-4">
          <h3 class="mb-3 text-sm font-medium">Outputs (primary + co-products)</h3>
          <DomainDataTable
            :columns="[
              { key: 'product', label: 'Product' },
              { key: 'yieldRatio', label: 'Yield ratio' },
              { key: 'uom', label: 'UoM' },
              { key: 'isPrimary', label: 'Primary' },
            ]"
            :rows="selected.outputsDetail.map((o) => ({ ...o, isPrimary: o.isPrimary ? 'Yes' : 'No' }))"
          />
          <p class="mt-2 text-xs text-muted">{{ selected.outputsSummary }}</p>
        </UiCard>
      </div>
      <ChartsSummitBarChart
        title="BOM cost mix per output unit"
        metric-id="bom-cost-mix"
        href="/make-and-trace/production/definitions"
        x-axis-label="Input material"
        y-axis-label="Cost contribution"
        unit="TZS"
        :data="selected.bomCostChart"
      />
      <UiCard class="p-4">
        <h3 class="mb-2 text-sm font-medium">Route</h3>
        <p class="text-sm text-muted">{{ selected.route.join(' → ') }}</p>
      </UiCard>
    </template>
  </div>
</template>
