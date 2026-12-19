<script setup lang="ts">
definePageMeta({ layout: 'app' })
const route = useRoute()
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const { queryParams } = useWorkspaceFilters('sell')
const data = await $fetch(`/api/crm/accounts/${route.params.id}`, { query: queryParams.value })
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      :entity-label="String(route.params.id)"
      :title="data.account?.name || 'Customer 360'"
      subtitle="Account, contacts, opportunities, orders, invoices, and activities in one traceable view."
    />
    <CrmAccountHeader :account="data.account" />

    <div class="grid gap-4 lg:grid-cols-2">
      <UiCard class="p-4">
        <h3 class="mb-3 text-sm font-medium">Contacts</h3>
        <DomainDataTable
          :columns="[
            { key: 'name', label: 'Name' },
            { key: 'role', label: 'Role' },
            { key: 'email', label: 'Email' },
          ]"
          :rows="data.contacts"
        />
      </UiCard>
      <UiCard class="p-4">
        <h3 class="mb-3 text-sm font-medium">Opportunities</h3>
        <DomainDataTable
          :columns="[
            { key: 'name', label: 'Name' },
            { key: 'stage', label: 'Stage' },
            { key: 'date', label: 'Date' },
            { key: 'amount', label: 'Amount' },
          ]"
          :rows="data.opportunities.map((o) => ({ ...o, amount: o.amount.toLocaleString() }))"
        >
          <template #cell-stage="{ row }">
            <DomainStatusBadge :value="String(row.stage)" />
          </template>
        </DomainDataTable>
      </UiCard>
    </div>

    <div class="grid gap-4 lg:grid-cols-2">
      <UiCard class="p-4">
        <h3 class="mb-3 text-sm font-medium">Sales orders</h3>
        <DomainDataTable
          :columns="[
            { key: 'id', label: 'Order' },
            { key: 'date', label: 'Date' },
            { key: 'status', label: 'Status' },
          ]"
          :rows="data.orders"
          :row-link="(row) => '/sell-and-settle/crm/orders'"
        >
          <template #cell-status="{ row }">
            <DomainStatusBadge :value="String(row.status)" />
          </template>
        </DomainDataTable>
      </UiCard>
      <UiCard class="p-4">
        <h3 class="mb-3 text-sm font-medium">Invoices</h3>
        <DomainDataTable
          :columns="[
            { key: 'id', label: 'Invoice' },
            { key: 'date', label: 'Date' },
            { key: 'status', label: 'Status' },
            { key: 'amount', label: 'Amount' },
          ]"
          :rows="data.invoices.map((i) => ({ ...i, amount: i.amount.toLocaleString() }))"
          :row-link="(row) => `/sell-and-settle/finance/invoices/${row.id}`"
        >
          <template #cell-status="{ row }">
            <DomainStatusBadge :value="String(row.status)" />
          </template>
        </DomainDataTable>
      </UiCard>
    </div>

    <UiCard class="p-4">
      <h3 class="mb-3 text-sm font-medium">Activity timeline</h3>
      <CrmActivityTimeline :activities="data.activities" />
    </UiCard>
  </div>
</template>