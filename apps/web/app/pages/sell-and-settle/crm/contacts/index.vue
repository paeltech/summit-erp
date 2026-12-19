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
    <DomainPageHeader title="Contacts" subtitle="People tied to accounts and opportunities." />
    <DomainDataTable
      :columns="[
        { key: 'name', label: 'Name' },
        { key: 'account', label: 'Account' },
        { key: 'role', label: 'Role' },
        { key: 'email', label: 'Email' },
      ]"
      :rows="data.contacts"
    />
  </div>
</template>