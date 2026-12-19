<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh, can } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { queryParams } = useWorkspaceFilters('run')
const { data: people, refresh: refreshPeople } = await useAsyncData('hr-people', () => api('/api/hr/employees'))
const { data: jobsData } = await useAsyncData('hr-jobs', () => api('/api/hr/jobs'))
const { data: leaveData, refresh: refreshLeave } = await useAsyncData(
  'hr-leave',
  () => api('/api/hr/leave', { query: queryParams.value }),
  { watch: [queryParams] },
)
const { data: attendanceData, refresh: refreshAttendance } = await useAsyncData(
  'hr-attendance',
  () => api('/api/hr/attendance', { query: queryParams.value }),
  { watch: [queryParams] },
)

const createOpen = ref(false)
const form = reactive({ name: '', department: 'Production', shift: 'Day A' })
const selectedId = ref('')
const boundaryKind = ref<'calendar' | 'shift'>('calendar')
const jobId = ref('')
const errorMessage = ref('')

const employees = computed(() => people.value?.employees || [])
const jobs = computed(() => jobsData.value?.jobs || [])
const leave = computed(() =>
  (leaveData.value?.leave || []).map((row: { date?: string; from?: string }) => ({
    ...row,
    date: row.date || row.from || '',
  })),
)
const selected = computed(() => employees.value.find((row: { id: string }) => row.id === selectedId.value) || employees.value[0])
const canViewPayroll = computed(() => Boolean(people.value?.canViewPayroll) && can('hr.payroll.read'))

watch(
  employees,
  (rows) => {
    if (!selectedId.value && rows[0]) selectedId.value = rows[0].id
  },
  { immediate: true },
)

async function createUnlinked() {
  errorMessage.value = ''
  try {
    await api('/api/hr/employees', {
      method: 'POST',
      body: { name: form.name, department: form.department, shift: form.shift },
    })
    createOpen.value = false
    await refreshPeople()
  } catch (error: unknown) {
    const err = error as { data?: { statusMessage?: string }; message?: string }
    errorMessage.value = err.data?.statusMessage || err.message || 'Could not create employee'
  }
}

async function saveBoundary() {
  if (!selected.value) return
  await api(`/api/hr/employees/${selected.value.id}`, {
    method: 'PUT',
    body: {
      dayBoundary: {
        kind: boundaryKind.value,
        timezone: 'Africa/Dar_es_Salaam',
        ...(boundaryKind.value === 'shift' ? { shiftId: selected.value.shift || 'Day A' } : {}),
      },
    },
  })
  await refreshPeople()
}

async function saveJob() {
  if (!selected.value) return
  await api(`/api/hr/employees/${selected.value.id}`, {
    method: 'PUT',
    body: { jobId: jobId.value },
  })
  await refreshPeople()
}

async function recordAttendance() {
  if (!selected.value) return
  await api('/api/hr/attendance', {
    method: 'POST',
    body: {
      employeeId: selected.value.id,
      date: '2026-12-19',
      kind: 'punch',
      clockIn: '07:00',
      clockOut: '16:00',
    },
  })
  await refreshAttendance()
}

async function approveLeave(id?: string) {
  const pending = id
    ? leave.value.find((row: { id: string; status: string }) => row.id === id)
    : leave.value.find((row: { status: string }) => row.status === 'requested')
  if (!pending) return
  await api(`/api/hr/leave/${pending.id}/approve`, { method: 'POST', body: { action: 'approve' } })
  await refreshLeave()
}

async function rejectLeave(id: string) {
  await api(`/api/hr/leave/${id}/approve`, { method: 'POST', body: { action: 'reject' } })
  await refreshLeave()
}

async function onLeaveAction(row: Record<string, unknown>, action: string) {
  if (action === 'approve') await approveLeave(String(row.id))
  if (action === 'reject') await rejectLeave(String(row.id))
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="HR" subtitle="People, jobs, attendance, and leave.">
      <template #actions>
        <UiButton data-testid="hr-create-employee" :disabled="!can('hr.write')" @click="createOpen = true">
          New employee
        </UiButton>
      </template>
    </DomainPageHeader>

    <UiCard class="p-4">
      <DomainDataTable
        :columns="[
          { key: 'name', label: 'Name' },
          { key: 'department', label: 'Department' },
          { key: 'shift', label: 'Shift' },
          { key: 'status', label: 'Status' },
        ]"
        :rows="employees.map((row: { id: string; name: string; department: string; shift: string; attendanceOnly?: boolean }) => ({
          ...row,
          status: row.attendanceOnly ? 'attendance only' : 'linked',
        }))"
      >
        <template #cell-status="{ row }">
          <UiBadge v-if="row.status === 'attendance only'">attendance only</UiBadge>
          <span v-else>linked</span>
        </template>
      </DomainDataTable>
    </UiCard>

    <UiCard v-if="selected" class="space-y-3 p-4">
      <h2 class="text-sm font-medium">{{ selected.name }}</h2>
      <UiFormField>
        <UiLabel for="hr-day-boundary-kind">Day boundary</UiLabel>
        <select
          id="hr-day-boundary-kind"
          data-testid="hr-day-boundary-kind"
          v-model="boundaryKind"
          class="flex h-9 w-full rounded-md border border-input bg-surface px-3 text-sm"
        >
          <option value="calendar">calendar</option>
          <option value="shift">shift</option>
        </select>
      </UiFormField>
      <UiButton data-testid="hr-save-boundary" size="sm" :disabled="!can('hr.write')" @click="saveBoundary">
        Save day boundary
      </UiButton>
      <UiFormField>
        <UiLabel>Job</UiLabel>
        <UiSelect
          v-model="jobId"
          :options="jobs.map((job: { id: string; title: string }) => ({ value: job.id, label: job.title }))"
        />
        <select data-testid="hr-assign-job" v-model="jobId" class="flex h-9 w-full rounded-md border border-input bg-surface px-3 text-sm">
          <option value="">Select job</option>
          <option v-for="job in jobs" :key="job.id" :value="job.id">{{ job.title }}</option>
        </select>
      </UiFormField>
      <UiButton data-testid="hr-save-job" size="sm" :disabled="!can('hr.write')" @click="saveJob">Assign job</UiButton>
      <UiButton data-testid="hr-record-attendance" size="sm" variant="outline" :disabled="!can('hr.write')" @click="recordAttendance">
        Record attendance
      </UiButton>
      <p v-if="canViewPayroll && selected.payroll" class="text-sm">Payroll on file</p>
    </UiCard>

    <UiCard class="p-4">
      <h2 class="mb-3 text-sm font-medium">Leave</h2>
      <DomainDataTable
        :columns="[
          { key: 'id', label: 'Request' },
          { key: 'date', label: 'Date' },
          { key: 'status', label: 'Status' },
          { key: 'reason', label: 'Reason' },
          { key: 'actions', label: 'Actions', sortable: false, searchable: false },
        ]"
        :rows="leave"
      >
        <template #cell-actions="{ row }">
          <DomainRowActions
            :row-id="String(row.id)"
            :actions="[
              { id: 'approve', label: 'Approve', permission: 'hr.leave.approve', hidden: String(row.status) !== 'requested' },
              { id: 'reject', label: 'Reject', permission: 'hr.leave.approve', hidden: String(row.status) !== 'requested', danger: true },
            ]"
            @select="onLeaveAction(row, $event)"
          />
        </template>
      </DomainDataTable>
      <UiButton data-testid="hr-approve-leave" class="mt-3" size="sm" :disabled="!can('hr.leave.approve')" @click="approveLeave()">
        Approve leave
      </UiButton>
    </UiCard>

    <UiDialog v-model:open="createOpen" title="New employee" description="Unlinked employees are valid and marked attendance only.">
      <form class="space-y-3" @submit.prevent="createUnlinked">
        <UiFormField>
          <UiLabel for="hr-employee-name">Name</UiLabel>
          <UiInput id="hr-employee-name" data-testid="hr-employee-name" v-model="form.name" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="hr-employee-department">Department</UiLabel>
          <UiInput id="hr-employee-department" data-testid="hr-employee-department" v-model="form.department" />
        </UiFormField>
        <p v-if="errorMessage" class="text-sm text-status-danger-fg">{{ errorMessage }}</p>
        <UiButton data-testid="hr-employee-save" type="submit">Save employee</UiButton>
      </form>
    </UiDialog>
  </div>
</template>
