<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh: refreshSession } = useSession()
await refreshSession()
if (!user.value) await navigateTo('/auth/sign-in')
const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('sell')
const { data: config } = await useAsyncData('workspace-config', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'crm-overview',
  () => api('/api/crm', { query: queryParams.value }),
  { watch: [queryParams] },
)

const decisions = computed(() => {
  const overdue = (data.value?.activities || [])
    .filter((a) => a.status === 'Overdue')
    .slice(0, 6)
    .map((a) => ({
      id: a.id,
      title: a.subject,
      detail: `${a.type} · ${a.account || 'No account'}`,
      status: 'Overdue',
      href: '/sell-and-settle/crm/activities',
      actionLabel: 'Follow up',
    }))
  const stalled = (data.value?.opportunities || [])
    .filter((o) => o.stage === 'Negotiation')
    .slice(0, 4)
    .map((o) => ({
      id: o.id,
      title: o.name,
      detail: `${o.account || '—'} · ${(o.amount / 1_000_000).toFixed(1)}M TZS`,
      status: o.stage,
      href: o.accountId ? `/sell-and-settle/crm/accounts/${o.accountId}` : '/sell-and-settle/crm/pipeline',
      actionLabel: 'Advance',
    }))
  return [...overdue, ...stalled].slice(0, 10)
})
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="CRM"
      subtitle="Pipeline health and overdue work — act on follow-ups before browsing master data."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="sell"
          hide-globals
          :filters="filters"
          :regions="config?.crmRegions"
          :account-types="config?.accountTypes"
          :show-search="false"
          @update:region="setFilter('region', $event)"
          @update:account-type="setFilter('accountType', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <NuxtLink to="/sell-and-settle/crm/pipeline"><UiButton size="sm">Pipeline board</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>
    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Could not load CRM. {{ error.message }}
      <UiButton class="ml-3" size="sm" variant="secondary" @click="refresh()">Retry</UiButton>
    </div>

    <template v-else-if="data">
      <div class="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        <DomainKpiCard v-for="kpi in data.kpis" :key="kpi.label" v-bind="kpi" />
      </div>
      <div class="grid gap-4 lg:grid-cols-3">
        <ChartsSummitDonutChart
          title="Pipeline by stage (M TZS)"
          metric-id="pipeline-value"
          href="/sell-and-settle/crm/pipeline"
          total-label="M TZS"
          subtitle="Open value mix by stage"
          :data="data.pipelineChart"
        />
        <ChartsSummitFunnelChart
          title="Conversion funnel"
          metric-id="pipeline-value"
          href="/sell-and-settle/crm/pipeline"
          :data="data.funnelChart || data.pipelineChart"
        />
        <ChartsSummitBarChart
          title="Overdue activities by type"
          metric-id="crm-overdue-activities"
          href="/sell-and-settle/crm/activities"
          x-axis-label="Activity type"
          y-axis-label="Count"
          :data="data.overdueChart"
        />
      </div>

      <DomainDecisionQueue
        title="Commercial decisions"
        subtitle="Overdue activities and negotiation-stage opportunities that need an owner call."
        :items="decisions"
        empty-title="No overdue or stalled items"
        empty-description="Overdue CRM work and late-stage opportunities will appear here."
      />

      <DomainRecordBrowse title="Browse opportunities in scope" href="/sell-and-settle/crm/accounts" link-label="Accounts">
        <DomainDataTable
          :columns="[
            { key: 'name', label: 'Opportunity' },
            { key: 'date', label: 'Date' },
            { key: 'account', label: 'Account' },
            { key: 'stage', label: 'Stage' },
            { key: 'amount', label: 'Amount (TZS)' },
          ]"
          :rows="data.opportunities.map((o) => ({ ...o, amount: o.amount.toLocaleString() }))"
          :row-link="(row) => (row.accountId ? `/sell-and-settle/crm/accounts/${row.accountId}` : '/sell-and-settle/crm/pipeline')"
        >
          <template #cell-stage="{ row }">
            <DomainStatusBadge :value="String(row.stage)" />
          </template>
        </DomainDataTable>
      </DomainRecordBrowse>
    </template>
    <div v-else class="text-sm text-muted">Loading CRM…</div>
  </div>
</template>
