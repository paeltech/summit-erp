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
    <DomainPageHeader title="Organization" subtitle="Facilities and operating sites." />
    <DomainDataTable
      :columns="[
        { key: 'name', label: 'Facility' },
        { key: 'location', label: 'Location' },
        { key: 'id', label: 'ID' },
      ]"
      :rows="data.facilities"
    />
  </div>
</template>