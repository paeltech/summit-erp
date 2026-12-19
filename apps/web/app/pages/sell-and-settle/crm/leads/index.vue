<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh, can } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('sell')
const { data: config } = await useAsyncData('workspace-config-leads', () => api('/api/config'))
const { data, pending, error, refresh: refreshData } = await useAsyncData(
  'crm-leads',
  () => api('/api/crm', { query: queryParams.value }),
  { watch: [queryParams] },
)

const crud = ref<{ openEdit: (row: Record<string, unknown>) => void; remove: (row: Record<string, unknown>) => Promise<void> } | null>(null)

const leadFields = [
  { key: 'name', label: 'Name', type: 'text' as const, required: true },
  { key: 'company', label: 'Company', type: 'text' as const, required: true },
  { key: 'email', label: 'Email', type: 'text' as const, required: true },
  { key: 'source', label: 'Source', type: 'text' as const },
  { key: 'status', label: 'Status', type: 'text' as const },
]

async function onLeadAction(row: Record<string, unknown>, action: string) {
  if (action === 'convert') await navigateTo(`/sell-and-settle/crm/leads/convert?lead=${row.id}`)
  if (action === 'edit') crud.value?.openEdit(row)
  if (action === 'delete') await crud.value?.remove(row)
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Leads" subtitle="Pre-account demand with source attribution.">
      <template #actions>
        <DomainWorkspaceFilters
          scope="sell"
          hide-globals
          :filters="filters"
          :regions="config?.crmRegions"
          :account-types="config?.accountTypes"
          :status-options="[{ id: 'New', label: 'New' }, { id: 'Contacted', label: 'Contacted' }, { id: 'Qualified', label: 'Qualified' }, { id: 'Converted', label: 'Converted' }]"
          @update:region="setFilter('region', $event)"
          @update:account-type="setFilter('accountType', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refreshData()">Refresh</UiButton>
        <DomainEntityCrudPanel
          ref="crud"
          resource="leads"
          label="Lead"
          :fields="leadFields"
          :can-write="can('crm.write')"
          :defaults="{ status: 'New', source: 'Inbound' }"
          @saved="refreshData()"
        />
        <NuxtLink to="/sell-and-settle/crm/leads/convert" class="inline-flex h-9 items-center rounded-md bg-brand-gold px-4 text-sm font-medium text-white hover:opacity-90">
          Convert lead
        </NuxtLink>
      </template>
    </DomainPageHeader>
    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <DomainDataTable
      v-else-if="data"
      :columns="[
        { key: 'name', label: 'Lead' },
        { key: 'company', label: 'Company' },
        { key: 'status', label: 'Status' },
        { key: 'source', label: 'Source' },
        { key: 'owner', label: 'Owner' },
        { key: 'actions', label: 'Actions', sortable: false, searchable: false },
      ]"
      :rows="data.leads"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
      <template #cell-actions="{ row }">
        <DomainRowActions
          :row-id="String(row.id)"
          :actions="[
            { id: 'convert', label: 'Convert', permission: 'crm.write', hidden: String(row.status) === 'Converted' },
            { id: 'edit', label: 'Edit', permission: 'crm.write' },
            { id: 'delete', label: 'Delete', permission: 'crm.write', danger: true },
          ]"
          @select="onLeadAction(row, $event)"
        />
      </template>
    </DomainDataTable>
  </div>
</template>
