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

const employeeFields = [
  { key: 'name', label: 'Name', type: 'text' as const, required: true },
  { key: 'department', label: 'Department', type: 'text' as const, required: true },
  { key: 'shift', label: 'Shift', type: 'text' as const },
]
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
      ]"
      :rows="data.employees"
    />
  </div>
</template>
