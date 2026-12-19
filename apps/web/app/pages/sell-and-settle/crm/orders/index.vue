<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const { queryParams } = useWorkspaceFilters('sell')
const data = await api('/api/crm', { query: queryParams.value })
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
        { key: 'account', label: 'Account' },
        { key: 'date', label: 'Date' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="data.salesOrders"
      :row-link="(row) => `/sell-and-settle/crm/accounts/${row.accountId}`"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>