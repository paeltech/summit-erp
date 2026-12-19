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
    <DomainPageHeader title="People" subtitle="Workforce users and facility assignment." />
    <DomainDataTable
      :columns="[
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'role', label: 'Role' },
        { key: 'facilityId', label: 'Facility' },
      ]"
      :rows="data.users"
    />
  </div>
</template>