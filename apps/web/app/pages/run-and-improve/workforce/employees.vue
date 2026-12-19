<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh, can } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('run')
const { data: config } = await useAsyncData('workspace-config-employees', () => api('/api/config'))
const { data, pending, error, refresh: refreshData } = await useAsyncData(
  'workforce-employees',
  () => api('/api/workforce', { query: queryParams.value }),
  { watch: [queryParams] },
)

const crud = ref<{ openEdit: (row: Record<string, unknown>) => void; remove: (row: Record<string, unknown>) => Promise<void> } | null>(null)

const employeeFields = [
  { key: 'name', label: 'Name', type: 'text' as const, required: true },
  { key: 'department', label: 'Department', type: 'text' as const, required: true },
  { key: 'shift', label: 'Shift', type: 'text' as const },
]

async function onEmployeeAction(row: Record<string, unknown>, action: string) {
  if (action === 'edit') crud.value?.openEdit(row)
  if (action === 'delete') await crud.value?.remove(row)
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Employees" subtitle="Department and shift roster.">
      <template #actions>
        <DomainWorkspaceFilters
          scope="run"
          hide-globals
          :filters="filters"
          :departments="config?.departments"
          :priorities="config?.priorities"
          @update:department="setFilter('department', $event)"
          @update:priority="setFilter('priority', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refreshData()">Refresh</UiButton>
        <DomainEntityCrudPanel
          ref="crud"
          resource="employees"
          label="Employee"
          :fields="employeeFields"
          :can-write="can('workforce.write')"
          :defaults="{ department: 'Production', shift: 'Day' }"
          @saved="refreshData()"
        />
      </template>
    </DomainPageHeader>

    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <DomainDataTable
      v-else-if="data"
      :columns="[
        { key: 'name', label: 'Name' },
        { key: 'department', label: 'Department' },
        { key: 'shift', label: 'Shift' },
        { key: 'actions', label: 'Actions', sortable: false, searchable: false },
      ]"
      :rows="data.employees"
    >
      <template #cell-actions="{ row }">
        <DomainRowActions
          :row-id="String(row.id)"
          :actions="[
            { id: 'edit', label: 'Edit', permission: 'workforce.write' },
            { id: 'delete', label: 'Delete', permission: 'workforce.write', danger: true },
          ]"
          @select="onEmployeeAction(row, $event)"
        />
      </template>
    </DomainDataTable>
  </div>
</template>
