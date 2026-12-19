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

async function approve(id?: string) {
  const sessionId = id || selected.value?.id
  if (!sessionId) return
  await api(`/api/day-close/sessions/${sessionId}/approve`, { method: 'POST', body: {} })
  await refreshReview()
}

async function waive(id?: string) {
  const target = id
    ? incomplete.value.find((row: { id: string }) => row.id === id)
    : incomplete.value.find((row: { status: string }) => row.status !== 'submitted') || incomplete.value[0]
  if (!target) return
  await api(`/api/day-close/sessions/${target.id}/waive`, { method: 'POST', body: {} })
  await refreshReview()
}

async function onReviewAction(row: Record<string, unknown>, action: string) {
  if (action === 'approve') await approve(String(row.id))
  if (action === 'waive') await waive(String(row.id))
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Day-close review" subtitle="Supervisor queue of submitted closes. Approve always required." />
    <UiCard class="p-4">
      <DomainDataTable
        :columns="[
          { key: 'id', label: 'Session' },
          { key: 'date', label: 'Date' },
          { key: 'employeeId', label: 'Employee' },
          { key: 'status', label: 'Status' },
          { key: 'closeUnitKey', label: 'Close unit' },
          { key: 'actions', label: 'Actions', sortable: false, searchable: false },
        ]"
        :rows="sessions"
      >
        <template #cell-actions="{ row }">
          <DomainRowActions
            :row-id="String(row.id)"
            :actions="[{ id: 'approve', label: 'Approve', hidden: String(row.status) !== 'submitted' }]"
            @select="onReviewAction(row, $event)"
          />
        </template>
      </DomainDataTable>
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
      <UiButton data-testid="day-close-approve" @click="approve()">Approve</UiButton>
    </UiCard>
    <UiCard class="p-4">
      <h2 class="mb-3 text-sm font-medium">Incomplete prior days</h2>
      <DomainDataTable
        :columns="[
          { key: 'id', label: 'Session' },
          { key: 'date', label: 'Date' },
          { key: 'status', label: 'Status' },
          { key: 'actions', label: 'Actions', sortable: false, searchable: false },
        ]"
        :rows="incomplete"
      >
        <template #cell-actions="{ row }">
          <DomainRowActions
            :row-id="String(row.id)"
            :actions="[{ id: 'waive', label: 'Waive', hidden: String(row.status) === 'closed' }]"
            @select="onReviewAction(row, $event)"
          />
        </template>
      </DomainDataTable>
      <UiButton data-testid="day-close-waive" class="mt-3" variant="outline" @click="waive()">Waive</UiButton>
    </UiCard>
  </div>
</template>
