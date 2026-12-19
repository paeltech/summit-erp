<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('run')
const { data: config } = await useAsyncData('workspace-config-maint', () => api('/api/config'))
const { data, pending, error, refresh: refreshData } = await useAsyncData(
  'maintenance-overview',
  () => api('/api/maintenance', { query: queryParams.value }),
  { watch: [queryParams] },
)

const decisions = computed(() =>
  (data.value?.workOrders || [])
    .filter((w) => w.status !== 'Completed')
    .sort((a, b) => {
      const rank = { High: 0, Medium: 1, Low: 2 } as Record<string, number>
      return (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9)
    })
    .slice(0, 8)
    .map((w) => ({
      id: w.id,
      title: w.title,
      detail: `${w.asset} · ${w.priority}`,
      status: w.status,
      href: '/run-and-improve/maintenance/work-orders',
      actionLabel: 'Open WO',
    })),
)

const priorityMix = computed(() => {
  const counts: Record<string, number> = { High: 0, Medium: 0, Low: 0 }
  for (const w of data.value?.workOrders || []) {
    if (w.status === 'Completed') continue
    counts[w.priority] = (counts[w.priority] || 0) + 1
  }
  return Object.entries(counts).map(([label, value]) => ({ label, value }))
})

const assetMix = computed(() => {
  const counts: Record<string, number> = {}
  for (const a of data.value?.assets || []) {
    counts[a.status] = (counts[a.status] || 0) + 1
  }
  return Object.entries(counts).map(([label, value]) => ({ label, value }))
})
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Maintenance"
      subtitle="Priority mix and asset health — then clear high-priority work orders."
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
        <NuxtLink to="/run-and-improve/maintenance/work-orders"><UiButton size="sm">Work orders</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <template v-else-if="data">
      <div class="grid gap-4 md:grid-cols-4">
        <DomainKpiCard v-for="kpi in data.kpis" :key="kpi.label" :label="kpi.label" :value="kpi.value" />
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <ChartsSummitBarChart
          title="Open WOs by priority"
          href="/run-and-improve/maintenance/work-orders"
          x-axis-label="Priority"
          y-axis-label="Count"
          :data="priorityMix"
        />
        <ChartsSummitDonutChart
          title="Asset status mix"
          href="/run-and-improve/maintenance/assets"
          :data="assetMix"
        />
      </div>

      <DomainDecisionQueue
        title="Maintenance decisions"
        subtitle="Open work orders ranked by priority."
        :items="decisions"
        empty-title="No open maintenance WOs"
        empty-description="High and medium priority jobs will appear here."
      />

      <DomainRecordBrowse title="Browse assets & WOs" href="/run-and-improve/maintenance/assets" link-label="Assets">
        <div class="grid gap-4 lg:grid-cols-2">
          <DomainDataTable
            :columns="[
              { key: 'name', label: 'Asset' },
              { key: 'location', label: 'Location' },
              { key: 'status', label: 'Status' },
            ]"
            :rows="data.assets"
          >
            <template #cell-status="{ row }">
              <DomainStatusBadge :value="String(row.status)" />
            </template>
          </DomainDataTable>
          <DomainDataTable
            :columns="[
              { key: 'title', label: 'Title' },
              { key: 'asset', label: 'Asset' },
              { key: 'priority', label: 'Priority' },
              { key: 'date', label: 'Date' },
              { key: 'status', label: 'Status' },
            ]"
            :rows="data.workOrders"
          >
            <template #cell-status="{ row }">
              <DomainStatusBadge :value="String(row.status)" />
            </template>
          </DomainDataTable>
        </div>
      </DomainRecordBrowse>
    </template>
  </div>
</template>
