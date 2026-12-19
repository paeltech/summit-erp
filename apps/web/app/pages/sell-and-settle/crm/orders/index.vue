<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const { queryParams } = useWorkspaceFilters('sell')
const data = await api('/api/crm', { query: queryParams.value })

async function onOrderAction(row: Record<string, unknown>, action: string) {
  if (action === 'pick') await navigateTo('/sell-and-settle/fulfillment/pick')
  if (action === 'open') await navigateTo(`/sell-and-settle/crm/accounts/${row.accountId}`)
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Sales orders" subtitle="Approved demand linked to fulfillment and invoicing.">
      <template #actions>
        <NuxtLink to="/sell-and-settle/fulfillment" class="text-sm text-brand-gold hover:underline">Open fulfillment →</NuxtLink>
      </template>
    </DomainPageHeader>
    <DomainDataTable
      :columns="[
        { key: 'id', label: 'Order' },
        { key: 'date', label: 'Date' },
        { key: 'account', label: 'Account' },
        { key: 'status', label: 'Status' },
        { key: 'actions', label: 'Actions', sortable: false, searchable: false },
      ]"
      :rows="data.salesOrders"
      :row-link="(row) => `/sell-and-settle/crm/accounts/${row.accountId}`"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
      <template #cell-actions="{ row }">
        <DomainRowActions
          :row-id="String(row.id)"
          :actions="[
            { id: 'pick', label: 'Pick', permission: 'fulfillment.write', hidden: ['Dispatched', 'Delivered', 'Closed'].includes(String(row.status)) },
            { id: 'open', label: 'Open account' },
          ]"
          @select="onOrderAction(row, $event)"
        />
      </template>
    </DomainDataTable>
  </div>
</template>