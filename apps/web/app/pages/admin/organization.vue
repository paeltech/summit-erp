<script setup lang="ts">
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const data = await $fetch('/api/admin')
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