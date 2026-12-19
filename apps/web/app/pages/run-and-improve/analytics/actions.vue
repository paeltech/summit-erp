<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const { queryParams } = useWorkspaceFilters('run')
const data = await api('/api/analytics', { query: queryParams.value })
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Improvement actions" subtitle="Owner-assigned actions tied to metrics." />
    <DomainDataTable
      :columns="[
        { key: 'title', label: 'Action' },
        { key: 'dueAt', label: 'Due' },
        { key: 'owner', label: 'Owner' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="data.actions"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>