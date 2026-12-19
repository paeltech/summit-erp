<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('make')
const { data: config } = await useAsyncData('workspace-config-inventory', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'inventory-overview',
  () => api('/api/inventory', { query: queryParams.value }),
  { watch: [queryParams] },
)

const decisions = computed(() => {
  const rows: { id: string; title: string; detail?: string; status: string; href: string; actionLabel?: string }[] = []
  for (const t of data.value?.tanks || []) {
    if (t.cleaningState === 'Needs CIP') {
      rows.push({
        id: t.id,
        title: `${t.name} needs CIP`,
        detail: `${t.utilization}% util · ${t.headroomL} L headroom`,
        status: 'Needs CIP',
        href: '/make-and-trace/inventory/transfer',
        actionLabel: 'Plan transfer',
      })
    }
  }
  for (const lot of data.value?.stock || []) {
    if (lot.qcStatus === 'QC Hold') {
      rows.push({
        id: lot.id,
        title: `${lot.id} on QC hold`,
        detail: lot.product,
        status: 'QC Hold',
        href: '/make-and-trace/quality',
        actionLabel: 'Open quality',
      })
    }
  }
  for (const lot of data.value?.finishedLots || []) {
    if (lot.qcStatus === 'QC Hold') {
      rows.push({
        id: lot.id,
        title: `${lot.id} finished lot held`,
        detail: lot.product,
        status: 'QC Hold',
        href: String(lot.href),
        actionLabel: 'Open lot',
      })
    }
  }
  return rows.slice(0, 10)
})

const finishedStockRows = computed(() => (data.value?.finishedStock || []).map((row) => withMeasure(row)))
const materialStockRows = computed(() => (data.value?.materialStock || []).map((row) => withMeasure(row)))

const qcMix = computed(() => {
  const counts: Record<string, number> = {}
  for (const lot of [...(data.value?.stock || []), ...(data.value?.finishedLots || [])]) {
    const key = String(lot.qcStatus || 'Unknown')
    counts[key] = (counts[key] || 0) + 1
  }
  return Object.entries(counts).map(([label, value]) => ({ label, value }))
})
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Tanks & stock"
      subtitle="Finished goods on hand beside the Moshi materials that produced them — tanks, FG lots, and BOM consumption."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="make"
          hide-globals
          :filters="filters"
          :categories="config?.productCategories"
          :qc-statuses="config?.qcStatuses"
          @update:family="setFilter('family', $event)"
          @update:supplier-id="setFilter('supplierId', $event)"
          @update:qc-status="setFilter('qcStatus', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <NuxtLink to="/make-and-trace/inventory/transfer"><UiButton variant="outline" size="sm">Transfer</UiButton></NuxtLink>
        <NuxtLink to="/make-and-trace/inventory/products"><UiButton variant="outline" size="sm">Products</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Could not load inventory. {{ error.message }}
      <UiButton class="ml-3" size="sm" variant="secondary" @click="refresh()">Retry</UiButton>
    </div>

    <template v-else-if="data">
      <div class="grid gap-4 md:grid-cols-4 xl:grid-cols-5">
        <DomainKpiCard
          v-for="kpi in data.kpis"
          :key="kpi.label"
          :label="kpi.label"
          :value="kpi.value"
          :suffix="kpi.suffix"
          :href="kpi.href"
          :delta="kpi.delta"
        />
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <ChartsSummitBarChart
          title="Tank utilization %"
          metric-id="tank-utilization"
          href="/make-and-trace/inventory"
          x-axis-label="Tank"
          y-axis-label="Utilization"
          unit="%"
          :data="data.utilizationChart"
        />
        <ChartsSummitDonutChart
          title="Stock QC mix"
          metric-id="qc-hold-count"
          href="/make-and-trace/quality"
          :data="qcMix"
        />
      </div>

      <DomainDecisionQueue
        title="Inventory blockers"
        subtitle="CIP tanks and QC-held lots that block transfer, bottling, or dispatch."
        :items="decisions"
        empty-title="No CIP or hold blockers"
        empty-description="Tanks needing CIP and lots on hold will appear here."
      />

      <section class="space-y-3">
        <div>
          <h2 class="text-sm font-medium text-ink">Finished goods on hand</h2>
          <p class="text-xs text-muted">SKU balances from finished lots, with materials consumed via the producing work order / BOM.</p>
        </div>
        <DomainDataTable
          :columns="[
            { key: 'sku', label: 'SKU' },
            { key: 'product', label: 'Finished good' },
            { key: 'lots', label: 'Lots' },
            { key: 'available', label: 'Quantity' },
            { key: 'measure', label: 'Measure' },
            { key: 'reserved', label: 'Reserved' },
            { key: 'materialsSummary', label: 'Produced from' },
          ]"
          :rows="finishedStockRows"
          :row-link="(row) => String(row.href)"
        />
      </section>

      <section class="space-y-3">
        <div>
          <h2 class="text-sm font-medium text-ink">Materials on hand</h2>
          <p class="text-xs text-muted">Raw materials and packaging available at Moshi — linked to the finished SKUs that consume them.</p>
        </div>
        <DomainDataTable
          :columns="[
            { key: 'sku', label: 'SKU' },
            { key: 'product', label: 'Material' },
            { key: 'itemType', label: 'Type' },
            { key: 'available', label: 'Quantity' },
            { key: 'measure', label: 'Measure' },
            { key: 'usedInFg', label: 'Used in FG' },
          ]"
          :rows="materialStockRows"
        />
      </section>

      <DomainRecordBrowse title="Browse tanks & finished lots" href="/make-and-trace/inventory/products" link-label="Product labels">
        <div class="grid gap-4 lg:grid-cols-2">
          <DomainDataTable
            :columns="[
              { key: 'name', label: 'Tank' },
              { key: 'contentsL', label: 'Contents (L)' },
              { key: 'utilization', label: 'Util %' },
              { key: 'cleaningState', label: 'CIP' },
            ]"
            :rows="data.tanks"
          >
            <template #cell-cleaningState="{ row }">
              <DomainStatusBadge :value="String(row.cleaningState)" />
            </template>
          </DomainDataTable>
          <DomainDataTable
            :columns="[
              { key: 'id', label: 'Lot' },
              { key: 'date', label: 'Date' },
              { key: 'sku', label: 'SKU' },
              { key: 'available', label: 'Available' },
              { key: 'materialsSummary', label: 'Produced from' },
              { key: 'qcStatus', label: 'QC' },
            ]"
            :rows="data.finishedLots"
            :row-link="(row) => String(row.href)"
          >
            <template #cell-qcStatus="{ row }">
              <DomainStatusBadge :value="String(row.qcStatus)" />
            </template>
          </DomainDataTable>
        </div>
      </DomainRecordBrowse>
    </template>
    <div v-else class="text-sm text-muted">Loading inventory…</div>
  </div>
</template>
