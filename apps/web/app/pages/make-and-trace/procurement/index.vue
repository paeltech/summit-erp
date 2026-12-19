<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('make')
const { data: config } = await useAsyncData('workspace-config', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'procurement-overview',
  () => api('/api/procurement', { query: queryParams.value }),
  { watch: [queryParams] },
)

const decisions = computed(() =>
  (data.value?.priorities || []).map((p) => ({
    id: String(p.id || p.item),
    title: String(p.title || p.item),
    detail: String(p.detail || 'Receiving variance or approval needs review'),
    status: p.status,
    href: String(p.href),
    actionLabel: String(p.actionLabel || 'Review'),
    severity: (p.severity as 'critical' | 'warning' | 'info') || 'warning',
    impact: p.impact ? String(p.impact) : undefined,
    suggestedAction: p.suggestedAction ? String(p.suggestedAction) : undefined,
    area: p.area ? String(p.area) : undefined,
    owner: p.owner ? String(p.owner) : undefined,
  })),
)
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Procurement"
      subtitle="Decide where spend and inbound are drifting — then clear receiving exceptions."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="make"
          hide-globals
          :filters="filters"
          :suppliers="data?.suppliers"
          :categories="config?.procurementCategories"
          :qc-statuses="config?.qcStatuses"
          @update:family="setFilter('family', $event)"
          @update:supplier-id="setFilter('supplierId', $event)"
          @update:qc-status="setFilter('qcStatus', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <NuxtLink to="/make-and-trace/procurement/requisitions/new"><UiButton size="sm">New requisition</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>
    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Could not load procurement. {{ error.message }}
      <UiButton class="ml-3" size="sm" variant="secondary" @click="refresh()">Retry</UiButton>
    </div>

    <template v-else-if="data">
      <div class="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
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
          title="Spend by category over time"
          metric-id="procurement-spend-mix"
          href="/make-and-trace/procurement/receipts"
          x-axis-label="Receipt date"
          y-axis-label="Spend"
          unit="M TZS"
          mode="grouped"
          :range="filters.range"
          :categories="data.spendByCategoryOverTime?.categories || []"
          :series="data.spendByCategoryOverTime?.series || []"
        />
        <ChartsSummitMultiLineChart
          title="Inbound by category over time"
          metric-id="inbound-by-category"
          href="/make-and-trace/procurement/receipts"
          x-axis-label="Receipt date"
          y-axis-label="Quantity received"
          :range="filters.range"
          :categories="data.inboundByCategoryOverTime?.categories || []"
          :series="data.inboundByCategoryOverTime?.series || []"
        />
        <ChartsSummitBarChart
          title="Inbound receipts (total)"
          metric-id="inbound-volume"
          href="/make-and-trace/procurement/receipts"
          x-axis-label="Receipt date"
          y-axis-label="Quantity received"
          :range="filters.range"
          :data="data.inboundChart"
        />
        <ChartsSummitBarChart
          title="Open PO quantity by category"
          metric-id="procurement-mix"
          href="/make-and-trace/procurement/purchase-orders"
          x-axis-label="Procurement category"
          y-axis-label="Planned quantity"
          :data="data.categoryChart"
        />
      </div>

      <DomainDecisionQueue
        title="Receiving decisions"
        subtitle="Variance vs dispatched qty — clear or escalate before QC release."
        :items="decisions"
        empty-title="No receiving variances in scope"
        empty-description="Posted receipts with measured variance will appear here."
      />

      <DomainRecordBrowse title="Browse POs & trips" href="/make-and-trace/procurement/purchase-orders">
        <div class="grid gap-4 lg:grid-cols-2">
          <DomainDataTable
            :columns="[
              { key: 'id', label: 'PO' },
              { key: 'date', label: 'Date' },
              { key: 'supplier', label: 'Supplier' },
              { key: 'status', label: 'Status' },
            ]"
            :rows="(data.purchaseOrders || []).slice(0, 8)"
            :row-link="(row) => `/make-and-trace/procurement/purchase-orders/${row.id}`"
          >
            <template #cell-status="{ row }">
              <DomainStatusBadge :value="String(row.status)" />
            </template>
          </DomainDataTable>
          <DomainDataTable
            :columns="[
              { key: 'id', label: 'Trip' },
              { key: 'date', label: 'Date' },
              { key: 'supplier', label: 'Supplier' },
              { key: 'status', label: 'Status' },
            ]"
            :rows="(data.trips || []).slice(0, 8)"
            :row-link="() => '/make-and-trace/procurement/trips'"
          >
            <template #cell-status="{ row }">
              <DomainStatusBadge :value="String(row.status)" />
            </template>
          </DomainDataTable>
        </div>
      </DomainRecordBrowse>
    </template>
    <div v-else class="text-sm text-muted">Loading procurement…</div>
  </div>
</template>
