<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { queryParams } = useWorkspaceFilters('home')
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let data: any = null
try {
  data = await api('/api/admin', { query: queryParams.value })
} catch {
  data = null
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Administration" subtitle="People, roles, facilities, and audit for the operating model." />
    <div v-if="!data" class="rounded-lg border border-border bg-card p-6 text-sm text-muted">
      Admin APIs require the <strong>admin</strong> role. Sign in as <code>admin@summit.local</code> to manage the tenant.
    </div>
    <template v-else>
      <div class="grid gap-4 md:grid-cols-4">
        <DomainKpiCard v-for="kpi in data.kpis" :key="kpi.label" v-bind="kpi" />
      </div>
      <div class="flex flex-wrap gap-3 text-sm">
        <NuxtLink to="/admin/people" class="text-brand-gold hover:underline">People</NuxtLink>
        <NuxtLink to="/admin/roles" class="text-brand-gold hover:underline">Roles</NuxtLink>
        <NuxtLink to="/admin/organization" class="text-brand-gold hover:underline">Organization</NuxtLink>
        <NuxtLink to="/admin/configuration" class="text-brand-gold hover:underline">Configuration</NuxtLink>
        <NuxtLink to="/admin/audit" class="text-brand-gold hover:underline">Audit</NuxtLink>
      </div>
    </template>
  </div>
</template>