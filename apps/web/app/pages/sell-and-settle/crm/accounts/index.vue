<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh, can } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('sell')
const { data: config } = await useAsyncData('workspace-config-accounts', () => api('/api/config'))
const { data, pending, error, refresh: refreshData } = await useAsyncData(
  'crm-accounts',
  () => api('/api/crm', { query: queryParams.value }),
  { watch: [queryParams] },
)

const crud = ref<{ openEdit: (row: Record<string, unknown>) => void; remove: (row: Record<string, unknown>) => Promise<void> } | null>(null)

const accountFields = [
  { key: 'name', label: 'Name', type: 'text' as const, required: true },
  { key: 'type', label: 'Type', type: 'text' as const, required: true },
  { key: 'region', label: 'Region', type: 'text' as const, required: true },
  { key: 'creditLimit', label: 'Credit limit', type: 'number' as const },
  { key: 'terms', label: 'Terms', type: 'text' as const },
  { key: 'status', label: 'Status', type: 'text' as const },
]

async function onAccountAction(row: Record<string, unknown>, action: string) {
  if (action === 'edit') crud.value?.openEdit(row)
  if (action === 'delete') await crud.value?.remove(row)
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Accounts" subtitle="Key accounts with open pipeline and credit posture.">
      <template #actions>
        <DomainWorkspaceFilters
          scope="sell"
          hide-globals
          :filters="filters"
          :regions="config?.crmRegions"
          :account-types="config?.accountTypes"
          :status-options="[{ id: 'Active', label: 'Active' }, { id: 'Inactive', label: 'Inactive' }]"
          @update:region="setFilter('region', $event)"
          @update:account-type="setFilter('accountType', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refreshData()">Refresh</UiButton>
        <DomainEntityCrudPanel
          ref="crud"
          resource="accounts"
          label="Account"
          :fields="accountFields"
          :can-write="can('crm.write')"
          :defaults="{ type: 'Distributor', region: 'Northern', terms: 'Net 30', status: 'Active', creditLimit: 0 }"
          @saved="refreshData()"
        />
      </template>
    </DomainPageHeader>
    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      {{ error.message }}
    </div>
    <DomainDataTable
      v-else-if="data"
      :columns="[
        { key: 'name', label: 'Account' },
        { key: 'type', label: 'Type' },
        { key: 'region', label: 'Region' },
        { key: 'owner', label: 'Owner' },
        { key: 'status', label: 'Status' },
        { key: 'actions', label: 'Actions', sortable: false, searchable: false },
      ]"
      :rows="data.accounts"
      :row-link="(row) => `/sell-and-settle/crm/accounts/${row.id}`"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
      <template #cell-actions="{ row }">
        <DomainRowActions
          :row-id="String(row.id)"
          :actions="[
            { id: 'edit', label: 'Edit', permission: 'crm.write' },
            { id: 'delete', label: 'Delete', permission: 'crm.write', danger: true },
          ]"
          @select="onAccountAction(row, $event)"
        />
      </template>
    </DomainDataTable>
  </div>
</template>
