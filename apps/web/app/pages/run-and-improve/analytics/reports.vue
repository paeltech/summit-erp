<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('run')
const { data: config } = await useAsyncData('workspace-config-reports', () => api('/api/config'))
const { data, pending, error, refresh: refreshData } = await useAsyncData(
  'analytics-reports',
  () => api('/api/analytics', { query: queryParams.value }),
  { watch: [queryParams] },
)

const reports = computed(() =>
  (data.value?.metrics || []).map((m) => ({
    id: m.id,
    name: `${m.name} report`,
    grain: m.grain,
    path: m.sourcePath,
  })),
)
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Reports"
      subtitle="Cross-journey report views and metric-backed catalog with source navigation."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="run"
          hide-globals
          :filters="filters"
          :departments="config?.departments"
          :priorities="config?.priorities"
          :show-search="false"
          @update:department="setFilter('department', $event)"
          @update:priority="setFilter('priority', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refreshData()">Refresh</UiButton>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <template v-else-if="data">
      <div class="grid gap-4 lg:grid-cols-2">
        <ChartsSummitBarChart
          title="Inbound volume (L)"
          metric-id="inbound-volume"
          href="/make-and-trace/procurement/receipts"
          x-axis-label="Receipt date"
          y-axis-label="Volume"
          unit="L"
          :range="filters.range"
          :data="data.inboundChart"
        />
        <ChartsSummitDonutChart
          title="Pipeline by stage (M TZS)"
          metric-id="pipeline-value"
          href="/sell-and-settle/crm/pipeline"
          total-label="M TZS"
          subtitle="Open value mix by stage"
          :data="data.pipelineChart"
        />
        <ChartsSummitDonutChart
          title="Lot QC mix"
          metric-id="qc-hold-count"
          href="/make-and-trace/quality"
          :data="data.qcChart"
        />
      </div>
      <UiCard class="p-4">
        <h3 class="mb-3 text-sm font-medium">Report catalog</h3>
        <DomainDataTable
          :columns="[
            { key: 'name', label: 'Report' },
            { key: 'grain', label: 'Grain' },
            { key: 'path', label: 'Source path' },
          ]"
          :rows="reports"
          :row-link="(row) => String(row.path)"
        />
      </UiCard>
    </template>
  </div>
</template>
