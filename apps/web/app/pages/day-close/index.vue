<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh, can } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
if (user.value?.role === 'cms_editor') await navigateTo('/auth/access-denied')

const { queryParams } = useWorkspaceFilters('home')
const { data, refresh: refreshSession } = await useAsyncData(
  'day-close-mine',
  () => api('/api/day-close/sessions/mine', { query: queryParams.value }),
  { watch: [queryParams] },
)
const session = computed(() => data.value?.current)
const lineRows = computed(() => (session.value?.lines || []).map((line: { uom?: string }) => withMeasure(line)))
const reason = ref('')
const errorMessage = ref('')
const expectedDraft = reactive<Record<string, number>>({})
const actualDraft = reactive<Record<string, number>>({})

watch(
  session,
  (current) => {
    for (const line of current?.lines || []) {
      expectedDraft[line.id] = line.expectedQty
      actualDraft[line.id] = line.actualQty
    }
  },
  { immediate: true },
)

const canSupervise = computed(() => can('admin.*') || can('production.release'))
const canEdit = computed(() => ['open', 'in_progress', 'returned'].includes(session.value?.status || ''))

async function openSession() {
  await api('/api/day-close/sessions', { method: 'POST', body: {} })
  await refreshSession()
}

async function saveLines() {
  errorMessage.value = ''
  if (!session.value) return
  const lines = session.value.lines.map((line: { id: string; expectedQty: number }) => {
    const expectedQty = Number(expectedDraft[line.id])
    const patch: Record<string, unknown> = { id: line.id, actualQty: Number(actualDraft[line.id]) }
    if (expectedQty !== line.expectedQty) {
      if (!reason.value.trim()) {
        errorMessage.value = 'Adjusting expected quantity needs a reason.'
        return null
      }
      patch.expectedQty = expectedQty
      patch.expectedAdjustReason = reason.value.trim()
    }
    return patch
  })
  if (lines.some((line: unknown) => !line)) return
  try {
    await api(`/api/day-close/sessions/${session.value.id}/lines`, { method: 'PUT', body: { lines } })
    await refreshSession()
  } catch (error: unknown) {
    const err = error as { data?: { statusMessage?: string }; message?: string }
    errorMessage.value = err.data?.statusMessage || err.message || 'Could not save lines'
  }
}

async function submitSession() {
  if (!session.value) return
  await saveLines()
  if (errorMessage.value) return
  await api(`/api/day-close/sessions/${session.value.id}/submit`, { method: 'POST', body: {} })
  await refreshSession()
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Close day" subtitle="Attest expected vs actual for your close unit. A supervisor always reviews.">
      <template #actions>
        <UiButton v-if="!session" data-testid="day-close-open" @click="openSession">Open session</UiButton>
      </template>
    </DomainPageHeader>

    <UiCard v-if="session" class="space-y-4 p-4">
      <div class="flex items-center gap-2">
        <UiBadge>{{ session.status }}</UiBadge>
        <span class="text-sm text-muted">{{ session.closeUnitKey }}</span>
      </div>
      <DomainDataTable
        :columns="[
          { key: 'label', label: 'Line' },
          { key: 'expectedQty', label: 'Expected' },
          { key: 'actualQty', label: 'Actual' },
          { key: 'measure', label: 'Measure' },
        ]"
        :rows="lineRows"
      >
        <template #cell-expectedQty="{ row }">
          <UiInput
            :data-testid="`day-close-expected-${row.id}`"
            v-model.number="expectedDraft[row.id]"
            type="number"
            :disabled="!canEdit"
          />
        </template>
        <template #cell-actualQty="{ row }">
          <UiInput
            :data-testid="`day-close-actual-${row.id}`"
            v-model.number="actualDraft[row.id]"
            type="number"
            :disabled="!canEdit"
          />
        </template>
      </DomainDataTable>
      <UiFormField>
        <UiLabel for="day-close-reason">Expected adjust reason</UiLabel>
        <UiInput id="day-close-reason" data-testid="day-close-reason" v-model="reason" :disabled="!canEdit" />
      </UiFormField>
      <p v-if="errorMessage" class="text-sm text-status-danger-fg">{{ errorMessage }}</p>
      <div class="flex gap-2">
        <UiButton data-testid="day-close-save" variant="outline" :disabled="!canEdit" @click="saveLines">Save draft</UiButton>
        <UiButton data-testid="day-close-submit" :disabled="!canEdit" @click="submitSession">Submit</UiButton>
        <UiButton v-if="canSupervise && session.status === 'submitted'" data-testid="day-close-approve" disabled>
          Approve
        </UiButton>
      </div>
    </UiCard>
  </div>
</template>
