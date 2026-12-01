<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) {
  await navigateTo('/auth/sign-in')
}

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('home')

const { data, pending, error, refresh: refreshHome } = await useAsyncData(
  'dashboard-home',
  () => api('/api/dashboard/home', { query: queryParams.value }),
  { watch: [queryParams] },
)

const decisions = computed(() =>
  (data.value?.situations || data.value?.priorities || []).map((p: Record<string, unknown>) => ({
    id: String(p.id || `${p.area}-${p.item || p.title}`),
    title: String(p.title || p.item || ''),
    detail: String(p.detail || `${p.area} · ${p.owner}`),
    status: String(p.status || ''),
    href: String(p.href || '/'),
    actionLabel: String(p.actionLabel || 'Resolve'),
    severity: (p.severity as 'critical' | 'warning' | 'info') || 'info',
    impact: p.impact ? String(p.impact) : undefined,
    suggestedAction: p.suggestedAction ? String(p.suggestedAction) : undefined,
    area: p.area ? String(p.area) : undefined,
    owner: p.owner ? String(p.owner) : undefined,
  })),
)

const entityLabel = computed(() => {
  const fac = data.value?.facilities?.[0]
  if (!fac) return ''
  return fac.legalEntityName ? `${fac.legalEntityName} · ${fac.name}` : fac.name
})

const assistActions = computed(() =>
  (data.value?.situations || []).slice(0, 3).map((s: Record<string, unknown>) => ({
    id: String(s.id || s.href),
    title: String(s.title || s.item || ''),
    detail: String(s.suggestedAction || s.impact || s.detail || ''),
    href: String(s.href || '/'),
    actionLabel: String(s.actionLabel || 'Resolve'),
    severity: (s.severity as 'critical' | 'warning' | 'info') || 'info',
  })),
)
</script>

<template>
  <div class="space-y-4">
    <DomainPageHeader
      :crumbs="[{ label: 'Home' }]"
      title="Executive workspace"
      :subtitle="entityLabel
        ? `${entityLabel} — exception-first ops across Make, Sell, and Run.`
        : 'Exception-first view of plant health — charts first, then situations that need a call.'"
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="home"
          hide-globals
          :filters="filters"
          :facilities="data?.facilities"
          @update:lens="setFilter('lens', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refreshHome()">Refresh</UiButton>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="rounded-lg border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Could not load the executive workspace. {{ error.message }}
      <UiButton class="ml-3" size="sm" variant="secondary" @click="refreshHome()">Retry</UiButton>
    </div>

    <DomainLoadingBlock v-else-if="pending && !data" label="Loading executive workspace" :rows="4" />

    <template v-else-if="data">
      <DomainAssistInsights :actions="assistActions" :insights="data.insights || []" />

      <div class="grid gap-2.5 md:grid-cols-3 xl:grid-cols-6">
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

      <div class="grid gap-3 lg:grid-cols-2">
        <ChartsSummitGroupedBarChart
          v-if="data.spendByCategoryOverTime?.series?.length"
          title="Material spend over time"
          metric-id="procurement-spend-mix"
          href="/make-and-trace/procurement"
          x-axis-label="Receipt date"
          y-axis-label="Spend"
          unit="M TZS"
          mode="grouped"
          :range="filters.range"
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
          :range="filters.range"
          :data="data.inboundChart"
        />
        <ChartsSummitDonutChart
          v-if="data.pipelineChart?.length"
          title="Open pipeline by stage"
          metric-id="pipeline-value"
          href="/sell-and-settle/crm/pipeline"
          total-label="M TZS"
          subtitle="Open value mix by stage"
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

      <DomainDecisionQueue
        title="Situations requiring a decision"
        subtitle="Approvals, variances, holds, overdue follow-ups, and open maintenance — ranked by severity."
        :items="decisions"
        empty-title="No open situations"
        empty-description="Receiving variance, QC holds, CRM overdue, and maintenance will land here."
      />

      <DomainRecordBrowse title="Situation source log" href="/run-and-improve/analytics/actions" link-label="Improvement actions">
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
  </div>
</template>
