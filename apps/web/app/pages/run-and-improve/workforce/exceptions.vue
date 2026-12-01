<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('run')
const { data: config } = await useAsyncData('workspace-config-exceptions', () => api('/api/config'))
const { data, pending, error, refresh: refreshData } = await useAsyncData(
  'workforce-exceptions',
  () => api('/api/workforce', { query: queryParams.value }),
  { watch: [queryParams] },
)
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Attendance exceptions" subtitle="Pending and resolved attendance issues.">
      <template #actions>
        <DomainWorkspaceFilters
          scope="run"
          hide-globals
          :filters="filters"
          :departments="config?.departments"
          :priorities="config?.priorities"
          :status-options="[{ id: 'Pending', label: 'Pending' }, { id: 'Resolved', label: 'Resolved' }]"
          @update:department="setFilter('department', $event)"
          @update:priority="setFilter('priority', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refreshData()">Refresh</UiButton>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <DomainDataTable
      v-else-if="data"
      :columns="[
        { key: 'employee', label: 'Employee' },
        { key: 'date', label: 'Date' },
        { key: 'issue', label: 'Issue' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="data.exceptions"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>
