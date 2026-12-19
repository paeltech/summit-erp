<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const { queryParams } = useWorkspaceFilters('home')
const data = await api('/api/admin', { query: queryParams.value })
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Audit journal" subtitle="Posted events with actor, source, and payload." />
    <DomainDataTable
      :columns="[
        { key: 'type', label: 'Type' },
        { key: 'at', label: 'Date' },
        { key: 'actorName', label: 'Actor' },
        { key: 'sourceId', label: 'Source' },
      ]"
      :rows="data.recentAudit"
    />
  </div>
</template>
