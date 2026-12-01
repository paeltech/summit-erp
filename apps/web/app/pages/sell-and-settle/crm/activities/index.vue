<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('sell')
const { data: config } = await useAsyncData('workspace-config-activities', () => api('/api/config'))
const { data, pending, error, refresh: refreshData } = await useAsyncData(
  'crm-activities',
  () => api('/api/crm', { query: queryParams.value }),
  { watch: [queryParams] },
)

const type = ref<'call' | 'meeting' | 'task' | 'note'>('task')
const subject = ref('')
const accountId = ref('')
const dueAt = ref('')
const message = ref('')

async function logActivity() {
  await api('/api/crm/activities', {
    method: 'POST',
    body: { type: type.value, subject: subject.value, accountId: accountId.value || undefined, dueAt: dueAt.value || undefined },
  })
  message.value = 'Activity logged'
  subject.value = ''
  await refreshData()
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Activities" subtitle="Calls, meetings, and tasks with overdue visibility.">
      <template #actions>
        <DomainWorkspaceFilters
          scope="sell"
          hide-globals
          :filters="filters"
          :regions="config?.crmRegions"
          :account-types="config?.accountTypes"
          :status-options="[{ id: 'Open', label: 'Open' }, { id: 'Overdue', label: 'Overdue' }, { id: 'Done', label: 'Done' }]"
          @update:region="setFilter('region', $event)"
          @update:account-type="setFilter('accountType', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refreshData()">Refresh</UiButton>
      </template>
    </DomainPageHeader>
    <div v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</div>
    <template v-else-if="data">
      <ChartsSummitBarChart
        title="Activities by type"
        metric-id="crm-overdue-activities"
        href="/sell-and-settle/crm/activities"
        :data="data.overdueChart"
      />
      <div class="grid gap-4 lg:grid-cols-3">
        <UiCard class="space-y-3 p-4 lg:col-span-2">
          <DomainDataTable
            :columns="[
              { key: 'subject', label: 'Subject' },
              { key: 'type', label: 'Type' },
              { key: 'account', label: 'Account' },
              { key: 'dueAt', label: 'Due' },
              { key: 'status', label: 'Status' },
            ]"
            :rows="data.activities ?? []"
          >
            <template #cell-status="{ row }">
              <DomainStatusBadge :value="String(row.status)" />
            </template>
          </DomainDataTable>
        </UiCard>
        <UiCard class="space-y-3 p-4">
          <h3 class="text-sm font-medium">Log activity</h3>
          <div class="space-y-2">
            <UiLabel>Type</UiLabel>
            <select v-model="type" class="h-9 w-full rounded-md border border-border px-3 text-sm">
              <option value="call">Call</option>
              <option value="meeting">Meeting</option>
              <option value="task">Task</option>
              <option value="note">Note</option>
            </select>
          </div>
          <div class="space-y-2">
            <UiLabel>Subject</UiLabel>
            <UiInput v-model="subject" />
          </div>
          <div class="space-y-2">
            <UiLabel>Account ID</UiLabel>
            <UiInput v-model="accountId" placeholder="ACC-001" />
          </div>
          <div class="space-y-2">
            <UiLabel>Due date</UiLabel>
            <UiInput v-model="dueAt" type="date" />
          </div>
          <UiButton variant="gold" :disabled="!subject" @click="logActivity">Post activity</UiButton>
          <p v-if="message" class="text-xs text-muted">{{ message }}</p>
        </UiCard>
      </div>
    </template>
  </div>
</template>
