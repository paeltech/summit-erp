<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('run')
const { data: config } = await useAsyncData('workspace-config-workforce', () => api('/api/config'))
const { data, pending, error, refresh: refreshData } = await useAsyncData(
  'workforce-overview',
  () => api('/api/workforce', { query: queryParams.value }),
  { watch: [queryParams] },
)

const decisions = computed(() =>
  (data.value?.exceptions || [])
    .filter((e) => e.status === 'Pending')
    .slice(0, 10)
    .map((e) => ({
      id: e.id,
      title: e.issue,
      detail: `${e.employee} · ${e.date}`,
      status: e.status,
      href: '/run-and-improve/workforce/exceptions',
      actionLabel: 'Resolve',
    })),
)

const deptMix = computed(() => {
  const counts: Record<string, number> = {}
  for (const e of data.value?.employees || []) {
    counts[e.department] = (counts[e.department] || 0) + 1
  }
  return Object.entries(counts).map(([label, value]) => ({ label, value }))
})

const exceptionMix = computed(() => {
  const counts: Record<string, number> = {}
  for (const e of data.value?.exceptions || []) {
    counts[e.status] = (counts[e.status] || 0) + 1
  }
  return Object.entries(counts).map(([label, value]) => ({ label, value }))
})
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Workforce"
      subtitle="Headcount mix and attendance exceptions — resolve pending issues before browsing the roster."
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
        <NuxtLink to="/run-and-improve/workforce/exceptions"><UiButton size="sm">Exceptions</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <template v-else-if="data">
      <div class="grid gap-4 md:grid-cols-4">
        <DomainKpiCard v-for="kpi in data.kpis" :key="kpi.label" :label="kpi.label" :value="kpi.value" />
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <ChartsSummitBarChart
          title="Headcount by department"
          href="/run-and-improve/workforce/employees"
          x-axis-label="Department"
          y-axis-label="People"
          :data="deptMix"
        />
        <ChartsSummitDonutChart
          title="Attendance exception mix"
          href="/run-and-improve/workforce/exceptions"
          :data="exceptionMix"
        />
      </div>

      <DomainDecisionQueue
        title="Attendance decisions"
        subtitle="Pending exceptions that need HR or supervisor action."
        :items="decisions"
        empty-title="No pending exceptions"
        empty-description="Attendance issues awaiting resolution will appear here."
      />

      <DomainRecordBrowse title="Browse employees" href="/run-and-improve/workforce/employees">
        <DomainDataTable
          :columns="[
            { key: 'name', label: 'Name' },
            { key: 'department', label: 'Department' },
            { key: 'shift', label: 'Shift' },
          ]"
          :rows="data.employees"
        />
      </DomainRecordBrowse>
    </template>
  </div>
</template>
