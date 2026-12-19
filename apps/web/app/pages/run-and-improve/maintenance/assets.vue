<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh, can } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('run')
const { data: config } = await useAsyncData('workspace-config-maint-assets', () => api('/api/config'))
const { data, pending, error, refresh: refreshData } = await useAsyncData(
  'maintenance-assets',
  () => api('/api/maintenance', { query: queryParams.value }),
  { watch: [queryParams] },
)

const crud = ref<{ openEdit: (row: Record<string, unknown>) => void; remove: (row: Record<string, unknown>) => Promise<void> } | null>(null)

const assetFields = [
  { key: 'name', label: 'Name', type: 'text' as const, required: true },
  { key: 'location', label: 'Location', type: 'text' as const },
  { key: 'status', label: 'Status', type: 'text' as const },
]

async function onAssetAction(row: Record<string, unknown>, action: string) {
  if (action === 'edit') crud.value?.openEdit(row)
  if (action === 'delete') await crud.value?.remove(row)
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Assets" subtitle="Equipment register for the Moshi plant floor.">
      <template #actions>
        <DomainWorkspaceFilters
          scope="run"
          hide-globals
          :filters="filters"
          :departments="config?.departments"
          :priorities="config?.priorities"
          :status-options="[{ id: 'Available', label: 'Available' }, { id: 'In maintenance', label: 'In maintenance' }]"
          @update:department="setFilter('department', $event)"
          @update:priority="setFilter('priority', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refreshData()">Refresh</UiButton>
        <DomainEntityCrudPanel
          ref="crud"
          resource="assets"
          label="Asset"
          :fields="assetFields"
          :can-write="can('maintenance.write')"
          :defaults="{ status: 'Available', location: 'Plant floor' }"
          @saved="refreshData()"
        />
      </template>
    </DomainPageHeader>

    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <DomainDataTable
      v-else-if="data"
      :columns="[
        { key: 'name', label: 'Asset' },
        { key: 'location', label: 'Location' },
        { key: 'status', label: 'Status' },
        { key: 'actions', label: 'Actions', sortable: false, searchable: false },
      ]"
      :rows="data.assets"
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
          @select="onAssetAction(row, $event)"
        />
      </template>
    </DomainDataTable>
  </div>
</template>
