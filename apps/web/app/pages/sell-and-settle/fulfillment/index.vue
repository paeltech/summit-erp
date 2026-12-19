<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh: refreshSession } = useSession()
await refreshSession()
if (!user.value) await navigateTo('/auth/sign-in')
const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('sell')
const { data: config } = await useAsyncData('workspace-config-fulfillment', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'fulfillment-overview',
  () => api('/api/fulfillment', { query: queryParams.value }),
  { watch: [queryParams] },
)

const decisions = computed(() => {
  const pick = (data.value?.salesOrders || [])
    .filter((so) => ['Approved', 'Reserved'].includes(so.status))
    .slice(0, 5)
    .map((so) => ({
      id: so.id,
      title: so.id,
      detail: `${so.account} · ready to pick`,
      status: so.status,
      href: '/sell-and-settle/fulfillment/pick',
      actionLabel: 'Pick',
    }))
  const dispatch = (data.value?.salesOrders || [])
    .filter((so) => so.status === 'Picked')
    .slice(0, 5)
    .map((so) => ({
      id: `d-${so.id}`,
      title: so.id,
      detail: `${so.account} · ready to dispatch`,
      status: so.status,
      href: '/sell-and-settle/fulfillment/dispatch',
      actionLabel: 'Dispatch',
    }))
  const transit = (data.value?.shipments || [])
    .filter((s) => s.status === 'In transit')
    .slice(0, 3)
    .map((s) => ({
      id: s.id,
      title: s.id,
      detail: `${s.account || s.salesOrderId} · ${s.cases} cases`,
      status: 'In transit',
      href: '/sell-and-settle/fulfillment/dispatch',
      actionLabel: 'Track',
    }))
  return [...pick, ...dispatch, ...transit].slice(0, 10)
})
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Fulfillment control tower"
      subtitle="Order/shipment mix first — then pick, dispatch, and in-transit exceptions."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="sell"
          hide-globals
          :filters="filters"
          :regions="config?.crmRegions"
          :account-types="config?.accountTypes"
          :status-options="[{ id: 'Approved', label: 'Approved' }, { id: 'Reserved', label: 'Reserved' }, { id: 'Picked', label: 'Picked' }, { id: 'In transit', label: 'In transit' }, { id: 'Delivered', label: 'Delivered' }]"
          @update:region="setFilter('region', $event)"
          @update:account-type="setFilter('accountType', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <NuxtLink to="/sell-and-settle/fulfillment/pick"><UiButton size="sm">Shop-floor pick</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Could not load fulfillment. {{ error.message }}
      <UiButton class="ml-3" size="sm" variant="secondary" @click="refresh()">Retry</UiButton>
    </div>

    <template v-else-if="data">
      <div class="grid gap-4 md:grid-cols-4">
        <DomainKpiCard v-for="kpi in data.kpis" :key="kpi.label" v-bind="kpi" />
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <ChartsSummitDonutChart
          title="Order & shipment mix"
          metric-id="otif"
          href="/sell-and-settle/fulfillment"
          :data="data.statusChart"
        />
        <ChartsSummitBarChart
          title="Cases by shipment"
          href="/sell-and-settle/fulfillment/dispatch"
          x-axis-label="Shipment"
          y-axis-label="Cases"
          :data="(data.shipments || []).map((s) => ({ label: s.id.replace('SHP-', ''), value: s.cases }))"
        />
      </div>

      <DomainDecisionQueue
        title="Fulfillment decisions"
        subtitle="Orders waiting to pick or dispatch, plus shipments still in transit."
        :items="decisions"
        empty-title="Nothing waiting on the dock"
        empty-description="Approved, reserved, picked, and in-transit work will appear here."
      />

      <DomainRecordBrowse title="Browse orders & shipments" href="/sell-and-settle/crm/orders" link-label="Sales orders">
        <div class="grid gap-4 lg:grid-cols-2">
          <DomainDataTable
            :columns="[
              { key: 'id', label: 'Order' },
              { key: 'date', label: 'Date' },
              { key: 'account', label: 'Account' },
              { key: 'status', label: 'Status' },
              { key: 'actions', label: 'Actions', sortable: false, searchable: false },
            ]"
            :rows="data.salesOrders"
          >
            <template #cell-status="{ row }">
              <DomainStatusBadge :value="String(row.status)" />
            </template>
            <template #cell-actions="{ row }">
              <DomainRowActions
                :row-id="String(row.id)"
                :actions="[
                  { id: 'pick', label: 'Pick', permission: 'fulfillment.write', hidden: ['Dispatched', 'Delivered', 'Closed'].includes(String(row.status)) },
                ]"
                @select="navigateTo('/sell-and-settle/fulfillment/pick')"
              />
            </template>
          </DomainDataTable>
          <DomainDataTable
            :columns="[
              { key: 'id', label: 'Shipment' },
              { key: 'date', label: 'Date' },
              { key: 'salesOrderId', label: 'Order' },
              { key: 'cases', label: 'Cases' },
              { key: 'status', label: 'Status' },
            ]"
            :rows="data.shipments"
          >
            <template #cell-status="{ row }">
              <DomainStatusBadge :value="String(row.status)" />
            </template>
          </DomainDataTable>
        </div>
      </DomainRecordBrowse>
    </template>
    <div v-else class="text-sm text-muted">Loading fulfillment…</div>
  </div>
</template>
