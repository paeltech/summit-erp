<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('make')
const { data: config } = await useAsyncData('workspace-config-production', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'production-overview',
  () => api('/api/production', { query: queryParams.value }),
  { watch: [queryParams] },
)

async function onWorkOrderAction(row: Record<string, unknown>, action: string) {
  if (action === 'execute') await navigateTo('/make-and-trace/production/execute')
  if (action === 'open') await navigateTo(String(row.href))
}

const decisions = computed(() => {
  const rows = (data.value?.workOrders || [])
    .filter((w) => !['Closed', 'Complete', 'Completed'].includes(String(w.status)))
    .slice(0, 8)
    .map((w) => ({
      id: w.id,
      title: w.id,
      detail: `${w.product} · ${w.targetLitres} L target`,
      status: String(w.status),
      href: String(w.href),
      actionLabel: w.status === 'Released' ? 'Execute' : 'Open WO',
    }))
  return rows
})

const statusMix = computed(() => {
  const counts: Record<string, number> = {}
  for (const w of data.value?.workOrders || []) {
    counts[w.status] = (counts[w.status] || 0) + 1
  }
  return Object.entries(counts).map(([label, value]) => ({ label, value }))
})
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Production"
      subtitle="Output trends and open work orders that need release or shop-floor execution."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="make"
          hide-globals
          :filters="filters"
          :categories="config?.productCategories"
          :qc-statuses="config?.qcStatuses"
          :show-search="false"
          @update:family="setFilter('family', $event)"
          @update:supplier-id="setFilter('supplierId', $event)"
          @update:qc-status="setFilter('qcStatus', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <NuxtLink to="/make-and-trace/production/definitions"><UiButton variant="outline" size="sm">Definitions</UiButton></NuxtLink>
        <NuxtLink to="/make-and-trace/production/execute"><UiButton size="sm">Shop-floor execute</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Could not load production. {{ error.message }}
      <UiButton class="ml-3" size="sm" variant="secondary" @click="refresh()">Retry</UiButton>
    </div>

    <template v-else-if="data">
      <div class="grid gap-4 md:grid-cols-4">
        <DomainKpiCard
          v-for="kpi in data.kpis"
          :key="kpi.label"
          :label="kpi.label"
          :value="kpi.value"
          :href="kpi.href"
        />
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <ChartsSummitGroupedBarChart
          title="Output by product over time"
          metric-id="production-output-mix"
          href="/make-and-trace/production"
          x-axis-label="Close date"
          y-axis-label="Output qty"
          mode="grouped"
          :range="filters.range"
          :categories="data.outputByProductOverTime?.categories || []"
          :series="data.outputByProductOverTime?.series || []"
        />
        <ChartsSummitBarChart
          title="Bottles by work order"
          metric-id="yield-rate"
          href="/make-and-trace/production"
          x-axis-label="Work order"
          y-axis-label="Bottles"
          :data="data.outputChart"
        />
        <ChartsSummitDonutChart
          title="Work order status mix"
          href="/make-and-trace/production"
          :data="statusMix"
        />
      </div>

      <DomainDecisionQueue
        title="Work orders to advance"
        subtitle="Release, execute, or close open production jobs."
        :items="decisions"
        empty-title="No open work orders"
        empty-description="Released and in-progress WOs will appear here."
      />

      <DomainRecordBrowse title="Browse work orders" href="/make-and-trace/production/definitions" link-label="Definitions">
        <DomainDataTable
          :columns="[
            { key: 'id', label: 'Work order' },
            { key: 'date', label: 'Date' },
            { key: 'product', label: 'Primary product' },
            { key: 'targetLitres', label: 'Target (L)' },
            { key: 'status', label: 'Status' },
            { key: 'actions', label: 'Actions', sortable: false, searchable: false },
          ]"
          :rows="data.workOrders"
          :row-link="(row) => String(row.href)"
        >
          <template #cell-status="{ row }">
            <DomainStatusBadge :value="String(row.status)" />
          </template>
          <template #cell-actions="{ row }">
            <DomainRowActions
              :row-id="String(row.id)"
              :actions="[
                { id: 'execute', label: 'Execute', permission: 'production.execute', hidden: ['Closed', 'Complete', 'Completed', 'Draft'].includes(String(row.status)) },
                { id: 'open', label: 'Open work order' },
              ]"
              @select="onWorkOrderAction(row, $event)"
            />
          </template>
        </DomainDataTable>
      </DomainRecordBrowse>
    </template>
    <div v-else class="text-sm text-muted">Loading production…</div>
  </div>
</template>
