<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh: refreshSession } = useSession()
await refreshSession()
if (!user.value) await navigateTo('/auth/sign-in')
const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('sell')
const { data: config } = await useAsyncData('workspace-config-finance', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'finance-overview',
  () => api('/api/finance', { query: queryParams.value }),
  { watch: [queryParams] },
)

async function onInvoiceAction(row: Record<string, unknown>, action: string) {
  if (action === 'pay') await navigateTo(`/sell-and-settle/finance/payments?invoice=${row.id}`)
  if (action === 'open') await navigateTo(`/sell-and-settle/finance/invoices/${row.id}`)
}

const decisions = computed(() =>
  (data.value?.invoices || [])
    .filter((i) => i.status === 'Overdue' || (i.balance > 0 && i.status !== 'Paid'))
    .sort((a, b) => (b.balance || 0) - (a.balance || 0))
    .slice(0, 8)
    .map((i) => ({
      id: i.id,
      title: i.id,
      detail: `${i.account} · balance ${Number(i.balance).toLocaleString()} TZS`,
      status: i.status,
      href: `/sell-and-settle/finance/invoices/${i.id}`,
      actionLabel: i.status === 'Overdue' ? 'Collect' : 'Apply payment',
    })),
)

const statusMix = computed(() => {
  const counts: Record<string, number> = {}
  for (const inv of data.value?.invoices || []) {
    counts[inv.status] = (counts[inv.status] || 0) + 1
  }
  return Object.entries(counts).map(([label, value]) => ({ label, value }))
})
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Accounts receivable"
      subtitle="Aging and mix first — then clear overdue and open balances."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="sell"
          hide-globals
          :filters="filters"
          :regions="config?.crmRegions"
          :account-types="config?.accountTypes"
          :status-options="[{ id: 'Open', label: 'Open' }, { id: 'Partial', label: 'Partial' }, { id: 'Paid', label: 'Paid' }, { id: 'Overdue', label: 'Overdue' }]"
          @update:region="setFilter('region', $event)"
          @update:account-type="setFilter('accountType', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <NuxtLink to="/sell-and-settle/finance/payments"><UiButton size="sm">Record payment</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Could not load finance. {{ error.message }}
      <UiButton class="ml-3" size="sm" variant="secondary" @click="refresh()">Retry</UiButton>
    </div>

    <template v-else-if="data">
      <div class="grid gap-4 md:grid-cols-4">
        <DomainKpiCard v-for="kpi in data.kpis" :key="kpi.label" v-bind="kpi" />
      </div>
      <div class="grid gap-4 lg:grid-cols-3">
        <ChartsSummitBarChart
          title="AR aging (M TZS)"
          metric-id="ar-outstanding"
          href="/sell-and-settle/finance"
          x-axis-label="Aging bucket"
          y-axis-label="Outstanding"
          unit="M TZS"
          :data="data.arChart"
        />
        <ChartsSummitBarChart
          title="Open balance by invoice (M TZS)"
          metric-id="ar-outstanding"
          href="/sell-and-settle/finance/payments"
          x-axis-label="Invoice"
          y-axis-label="Balance"
          unit="M TZS"
          :data="data.invoiceChart"
        />
        <ChartsSummitDonutChart
          title="Invoice status mix"
          href="/sell-and-settle/finance"
          :data="statusMix"
        />
      </div>

      <DomainDecisionQueue
        title="Collections decisions"
        subtitle="Overdue and open invoices ranked by remaining balance."
        :items="decisions"
        empty-title="No open AR decisions"
        empty-description="Overdue and unpaid invoices will appear here."
      />

      <DomainRecordBrowse title="Browse invoices" href="/sell-and-settle/finance/payments" link-label="Payments">
        <DomainDataTable
          :columns="[
            { key: 'id', label: 'Invoice' },
            { key: 'date', label: 'Date' },
            { key: 'account', label: 'Account' },
            { key: 'amount', label: 'Amount' },
            { key: 'balance', label: 'Balance' },
            { key: 'status', label: 'Status' },
            { key: 'actions', label: 'Actions', sortable: false, searchable: false },
          ]"
          :rows="data.invoices.map((i) => ({
            ...i,
            amount: i.amount.toLocaleString(),
            balanceLabel: i.balance.toLocaleString(),
            balance: i.balance,
          }))"
          :row-link="(row) => `/sell-and-settle/finance/invoices/${row.id}`"
        >
          <template #cell-balance="{ row }">
            {{ row.balanceLabel }}
          </template>
          <template #cell-status="{ row }">
            <DomainStatusBadge :value="String(row.status)" />
          </template>
          <template #cell-actions="{ row }">
            <DomainRowActions
              :row-id="String(row.id)"
              :actions="[
                { id: 'pay', label: 'Record payment', permission: 'finance.post', hidden: Number(row.balance) <= 0 },
                { id: 'open', label: 'Open invoice' },
              ]"
              @select="onInvoiceAction(row, $event)"
            />
          </template>
        </DomainDataTable>
      </DomainRecordBrowse>
    </template>
    <div v-else class="text-sm text-muted">Loading finance…</div>
  </div>
</template>
