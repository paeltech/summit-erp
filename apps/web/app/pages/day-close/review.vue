<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
if (user.value?.role === 'cms_editor') await navigateTo('/auth/access-denied')

const { queryParams } = useWorkspaceFilters('home')
const { data, refresh: refreshReview } = await useAsyncData(
  'day-close-review',
  () => api('/api/day-close/review', { query: queryParams.value }),
  { watch: [queryParams] },
)
const sessions = computed(() => data.value?.sessions || [])
const incomplete = computed(() => data.value?.incomplete || [])
const selected = computed(() => sessions.value[0])
const selectedLines = computed(() => (selected.value?.lines || []).map((line: { uom?: string }) => withMeasure(line)))

async function approve() {
  if (!selected.value) return
  await api(`/api/day-close/sessions/${selected.value.id}/approve`, { method: 'POST', body: {} })
  await refreshReview()
}

async function waive() {
  const target = incomplete.value.find((row: { status: string }) => row.status !== 'submitted') || incomplete.value[0]
  if (!target) return
  await api(`/api/day-close/sessions/${target.id}/waive`, { method: 'POST', body: {} })
  await refreshReview()
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Day-close review" subtitle="Supervisor queue of submitted closes. Approve always required." />
    <UiCard class="p-4">
      <DomainDataTable
        :columns="[
          { key: 'id', label: 'Session' },
          { key: 'employeeId', label: 'Employee' },
          { key: 'date', label: 'Date' },
          { key: 'status', label: 'Status' },
          { key: 'closeUnitKey', label: 'Close unit' },
        ]"
        :rows="sessions"
      />
    </UiCard>
    <UiCard v-if="selected" class="space-y-3 p-4">
      <h2 class="text-sm font-medium">Expected vs actual</h2>
      <DomainDataTable
        :columns="[
          { key: 'label', label: 'Line' },
          { key: 'expectedQty', label: 'Expected' },
          { key: 'actualQty', label: 'Actual' },
          { key: 'measure', label: 'Measure' },
        ]"
        :rows="selectedLines"
      />
      <UiButton data-testid="day-close-approve" @click="approve">Approve</UiButton>
    </UiCard>
    <UiCard class="p-4">
      <h2 class="mb-3 text-sm font-medium">Incomplete prior days</h2>
      <DomainDataTable
        :columns="[
          { key: 'id', label: 'Session' },
          { key: 'date', label: 'Date' },
          { key: 'status', label: 'Status' },
        ]"
        :rows="incomplete"
      />
      <UiButton data-testid="day-close-waive" class="mt-3" variant="outline" @click="waive">Waive</UiButton>
    </UiCard>
  </div>
</template>
