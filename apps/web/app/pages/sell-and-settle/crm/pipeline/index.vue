<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('sell')
const { data: config } = await useAsyncData('workspace-config-pipeline', () => api('/api/config'))
const { data, pending, error, refresh: refreshData } = await useAsyncData(
  'crm-pipeline',
  () => api('/api/crm', { query: queryParams.value }),
  { watch: [queryParams] },
)
const view = ref<'board' | 'list'>('board')

async function onOpportunityAction(row: Record<string, unknown>, action: string) {
  if (action === 'convert' || action === 'open') await navigateTo(`/sell-and-settle/crm/pipeline/${row.id}`)
}
const boardStages = ['Qualify', 'Proposal', 'Negotiation']
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Pipeline" subtitle="Stage-weighted opportunities with drill-down to accounts.">
      <template #actions>
        <DomainWorkspaceFilters
          scope="sell"
          hide-globals
          :filters="filters"
          :regions="config?.crmRegions"
          :account-types="config?.accountTypes"
          @update:region="setFilter('region', $event)"
          @update:account-type="setFilter('accountType', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refreshData()">Refresh</UiButton>
        <div class="inline-flex rounded-lg border border-border bg-secondary p-1">
          <button
            class="rounded-md px-3 py-1 text-sm"
            :class="view === 'board' ? 'bg-surface shadow-sm' : 'text-muted'"
            type="button"
            @click="view = 'board'"
          >
            Kanban
          </button>
          <button
            class="rounded-md px-3 py-1 text-sm"
            :class="view === 'list' ? 'bg-surface shadow-sm' : 'text-muted'"
            type="button"
            @click="view = 'list'"
          >
            List
          </button>
        </div>
      </template>
    </DomainPageHeader>
    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <template v-else-if="data">
      <div class="grid gap-4 lg:grid-cols-2">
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
      </div>
      <CrmPipelineBoard v-if="view === 'board'" :stages="boardStages" :opportunities="data.opportunities" />
      <DomainDataTable
        v-else
        :columns="[
          { key: 'name', label: 'Opportunity' },
          { key: 'date', label: 'Date' },
          { key: 'account', label: 'Account' },
          { key: 'stage', label: 'Stage' },
          { key: 'amount', label: 'Amount (TZS)' },
          { key: 'actions', label: 'Actions', sortable: false, searchable: false },
        ]"
        :rows="data.opportunities.map((o) => ({ ...o, amount: o.amount.toLocaleString() }))"
        :row-link="(row) => `/sell-and-settle/crm/pipeline/${row.id}`"
      >
        <template #cell-actions="{ row }">
          <DomainRowActions
            :row-id="String(row.id)"
            :actions="[
              { id: 'convert', label: 'Convert to order', permission: 'crm.write', hidden: String(row.stage) !== 'Won' && String(row.status) !== 'Won' },
              { id: 'open', label: 'Open opportunity' },
            ]"
            @select="onOpportunityAction(row, $event)"
          />
        </template>
      </DomainDataTable>
    </template>
  </div>
</template>
