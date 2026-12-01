<script setup lang="ts">
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) {
  await navigateTo('/auth/sign-in')
}

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('home')

const { data, pending, error, refresh: refreshHome } = await useAsyncData(
  'dashboard-home',
  () => $fetch('/api/dashboard/home', { query: queryParams.value }),
  { watch: [queryParams] },
)

const decisions = computed(() =>
  (data.value?.priorities || []).map((p) => ({
    id: `${p.area}-${p.item}`,
    title: p.item,
    detail: `${p.area} · ${p.owner}`,
    status: p.status,
    href: p.href,
    actionLabel: 'Resolve',
  })),
)
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      :crumbs="[{ label: 'Home' }]"
      title="Executive workspace"
      subtitle="Decision-led view of plant health — charts and KPIs first, then exceptions that need a call."
    >
      <template #actions>
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refreshHome()">Refresh</UiButton>
      </template>
    </DomainPageHeader>

    <DomainWorkspaceFilters
      scope="home"
      hide-globals
      :filters="filters"
      :facilities="data?.facilities"
      @update:lens="setFilter('lens', $event)"
      @reset="resetFilters()"
    />

    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Could not load the executive workspace. {{ error.message }}
      <UiButton class="ml-3" size="sm" variant="secondary" @click="refreshHome()">Retry</UiButton>
    </div>

    <template v-else-if="data">
      <!-- (a) KPIs + charts -->
      <div class="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        <DomainKpiCard
          v-for="kpi in data.kpis"
          :key="kpi.label"
          :label="kpi.label"
          :value="kpi.value"
          :delta="kpi.delta"
          :href="kpi.href"
          :suffix="kpi.suffix"
        />
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <ChartsSummitGroupedBarChart
          v-if="data.spendByCategoryOverTime?.series?.length"
          title="Material spend over time"
          metric-id="procurement-spend-mix"
          href="/make-and-trace/procurement"
          x-axis-label="Receipt date"
          y-axis-label="Spend"
          unit="M TZS"
          mode="stacked"
          :categories="data.spendByCategoryOverTime.categories"
          :series="data.spendByCategoryOverTime.series"
        />
        <ChartsSummitBarChart
          v-if="data.inboundChart?.length"
          title="Inbound volume"
          metric-id="inbound-volume"
          href="/make-and-trace/procurement/receipts"
          x-axis-label="Receipt date"
          y-axis-label="Volume"
          unit="L / ea"
          :data="data.inboundChart"
        />
        <ChartsSummitBarChart
          v-if="data.pipelineChart?.length"
          title="Open pipeline by stage"
          metric-id="pipeline-value"
          href="/sell-and-settle/crm/pipeline"
          x-axis-label="Pipeline stage"
          y-axis-label="Open value"
          unit="M TZS"
          :data="data.pipelineChart"
        />
        <ChartsSummitDonutChart
          v-if="data.qcChart?.length"
          title="Lot QC mix"
          metric-id="qc-hold-count"
          href="/make-and-trace/quality"
          :data="data.qcChart"
        />
        <ChartsSummitBarChart
          v-if="data.arChart?.length"
          title="AR aging"
          metric-id="ar-outstanding"
          href="/sell-and-settle/finance"
          x-axis-label="Aging bucket"
          y-axis-label="Outstanding"
          unit="M TZS"
          :data="data.arChart"
        />
      </div>

      <!-- (b) Decisions -->
      <DomainDecisionQueue
        title="Exceptions requiring a decision"
        subtitle="Approvals, variances, holds, overdue follow-ups, and open maintenance — act from the source record."
        :items="decisions"
        empty-title="No open priorities"
        empty-description="Receiving variance, QC holds, CRM overdue, and maintenance will land here."
      />

      <!-- (c) Raw records de-emphasized -->
      <DomainRecordBrowse title="Priority source log" href="/run-and-improve/analytics/actions" link-label="Improvement actions">
        <DomainDataTable
          :columns="[
            { key: 'area', label: 'Area' },
            { key: 'item', label: 'Item' },
            { key: 'status', label: 'Status' },
            { key: 'owner', label: 'Owner' },
          ]"
          :rows="data.priorities"
          :row-link="(row) => String(row.href)"
        >
          <template #cell-status="{ row }">
            <DomainStatusBadge :value="String(row.status)" />
          </template>
        </DomainDataTable>
      </DomainRecordBrowse>
    </template>
    <div v-else class="text-sm text-muted">Loading executive workspace…</div>
  </div>
</template>
