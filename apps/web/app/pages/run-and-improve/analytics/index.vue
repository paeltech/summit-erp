<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh: refreshSession } = useSession()
await refreshSession()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('run')
const { data: config } = await useAsyncData('workspace-config', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'analytics-overview',
  () => api('/api/analytics', { query: queryParams.value }),
  { watch: [queryParams] },
)

const decisions = computed(() =>
  (data.value?.actions || [])
    .filter((a) => a.status === 'Open' || a.status === 'In progress')
    .slice(0, 10)
    .map((a) => ({
      id: a.id,
      title: a.title,
      detail: `${a.owner} · due ${a.dueAt}`,
      status: a.status,
      href: '/run-and-improve/analytics/actions',
      actionLabel: 'Update',
    })),
)
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Metric library"
      subtitle="Action trend and open improvement work first — metric catalog is secondary."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="run"
          hide-globals
          :filters="filters"
          :departments="config?.departments"
          :priorities="config?.priorities"
          @update:department="setFilter('department', $event)"
          @update:priority="setFilter('priority', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <NuxtLink to="/run-and-improve/analytics/actions"><UiButton size="sm">Actions</UiButton></NuxtLink>
        <NuxtLink to="/run-and-improve/analytics/reports"><UiButton variant="outline" size="sm">Reports</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Could not load analytics. {{ error.message }}
      <UiButton class="ml-3" size="sm" variant="secondary" @click="refresh()">Retry</UiButton>
    </div>

    <template v-else-if="data">
      <div class="grid gap-4 md:grid-cols-4">
        <DomainKpiCard v-for="kpi in data.kpis" :key="kpi.label" v-bind="kpi" />
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <ChartsSummitLineChart
          title="Open improvement actions"
          href="/run-and-improve/analytics/actions"
          :data="data.trendChart"
        />
        <ChartsSummitBarChart
          title="Actions by owner"
          href="/run-and-improve/analytics/actions"
          x-axis-label="Owner"
          y-axis-label="Open count"
          :data="Object.entries(
            (data.actions || [])
              .filter((a) => a.status !== 'Completed')
              .reduce((acc: Record<string, number>, a) => {
                acc[a.owner] = (acc[a.owner] || 0) + 1
                return acc
              }, {}),
          ).map(([label, value]) => ({ label, value }))"
        />
      </div>

      <DomainDecisionQueue
        title="Improvement decisions"
        subtitle="Open and in-progress actions that need an owner update."
        :items="decisions"
        empty-title="No open actions"
        empty-description="Assigned improvement actions will appear here."
      />

      <DomainRecordBrowse title="Browse metric definitions" href="/run-and-improve/analytics/reports" link-label="Reports">
        <DomainDataTable
          :columns="[
            { key: 'name', label: 'Metric' },
            { key: 'formula', label: 'Formula' },
            { key: 'grain', label: 'Grain' },
          ]"
          :rows="data.metrics"
          :row-link="(row) => String(row.sourcePath)"
        />
      </DomainRecordBrowse>
    </template>
    <div v-else class="text-sm text-muted">Loading analytics…</div>
  </div>
</template>
