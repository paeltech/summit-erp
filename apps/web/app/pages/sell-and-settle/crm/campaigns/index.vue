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
    <DomainPageHeader title="Campaigns" subtitle="Field and digital demand programs." />
    <DomainDataTable
      :columns="[
        { key: 'name', label: 'Campaign' },
        { key: 'channel', label: 'Channel' },
        { key: 'memberCount', label: 'Members' },
        { key: 'responses', label: 'Responses' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="data.campaigns"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>