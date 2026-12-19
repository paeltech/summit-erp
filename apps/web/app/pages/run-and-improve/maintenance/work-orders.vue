<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh, can } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('run')
const { data: config } = await useAsyncData('workspace-config-maint-wos', () => api('/api/config'))
const { data, pending, error, refresh: refreshData } = await useAsyncData(
  'maintenance-wos',
  () => api('/api/maintenance', { query: queryParams.value }),
  { watch: [queryParams] },
)

const crud = ref<{ openEdit: (row: Record<string, unknown>) => void; remove: (row: Record<string, unknown>) => Promise<void> } | null>(null)

const woFields = [
  { key: 'assetId', label: 'Asset ID', type: 'text' as const, required: true },
  { key: 'title', label: 'Title', type: 'text' as const, required: true },
  {
    key: 'priority',
    label: 'Priority',
    type: 'select' as const,
    options: [
      { value: 'High', label: 'High' },
      { value: 'Medium', label: 'Medium' },
      { value: 'Low', label: 'Low' },
    ],
  },
  { key: 'status', label: 'Status', type: 'text' as const },
]

async function onWoAction(row: Record<string, unknown>, action: string) {
  if (action === 'edit') crud.value?.openEdit(row)
  if (action === 'delete') await crud.value?.remove(row)
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Maintenance work orders" subtitle="Priority jobs against plant assets.">
      <template #actions>
        <DomainWorkspaceFilters
          scope="run"
          hide-globals
          :filters="filters"
          :departments="config?.departments"
          :priorities="config?.priorities"
          :status-options="[{ id: 'Open', label: 'Open' }, { id: 'In progress', label: 'In progress' }, { id: 'Completed', label: 'Completed' }]"
          @update:department="setFilter('department', $event)"
          @update:priority="setFilter('priority', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refreshData()">Refresh</UiButton>
        <DomainEntityCrudPanel
          ref="crud"
          resource="maintenanceWos"
          label="Work order"
          :fields="woFields"
          :can-write="can('maintenance.write')"
          :defaults="{ priority: 'Medium', status: 'Open', assetId: data?.assets?.[0]?.id || '' }"
          @saved="refreshData()"
        />
      </template>
    </DomainPageHeader>

    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <DomainDataTable
      v-else-if="data"
      :columns="[
        { key: 'title', label: 'Title' },
        { key: 'date', label: 'Date' },
        { key: 'asset', label: 'Asset' },
        { key: 'priority', label: 'Priority' },
        { key: 'status', label: 'Status' },
        { key: 'actions', label: 'Actions', sortable: false, searchable: false },
      ]"
      :rows="data.workOrders"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
      <template #cell-actions="{ row }">
        <DomainRowActions
          :row-id="String(row.id)"
          :actions="[
            { id: 'edit', label: 'Edit', permission: 'maintenance.write' },
            { id: 'delete', label: 'Delete', permission: 'maintenance.write', danger: true },
          ]"
          @select="onWoAction(row, $event)"
        />
      </template>
    </DomainDataTable>
  </div>
</template>
