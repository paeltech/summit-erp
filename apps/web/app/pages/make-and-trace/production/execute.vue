<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/production', { query: queryParams.value })
const workOrderId = ref(data.workOrders[0]?.id || '')
const tankId = ref(data.tanks[0]?.id || '')
const actualLitres = ref(500)
const error = ref('')
const saving = ref(false)
const gateOpen = ref(false)

function isOpsGate(error: unknown) {
  const err = error as { statusCode?: number; data?: { code?: string }; message?: string }
  return err.statusCode === 409 || err.statusCode === 423 || err.data?.code === 'block_ops' || /close day|block_ops|prior/i.test(err.message || '')
}

async function submit() {
  error.value = ''
  saving.value = true
  try {
    const res = await api('/api/production/execute', {
      method: 'POST',
      body: {
        workOrderId: workOrderId.value,
        tankId: tankId.value,
        actualLitres: actualLitres.value,
        idempotencyKey: `exec-${workOrderId.value}-${Date.now()}`,
      },
    })
    await navigateTo(`/make-and-trace/production/work-orders/${res.workOrder?.id}`)
  } catch (e: unknown) {
    if (isOpsGate(e)) gateOpen.value = true
    error.value = e instanceof Error ? e.message : 'Execution failed'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <DomainPageHeader
      title="Execute work order"
      subtitle="Shop-floor capture — draw bulk from staging tank and post finished lot on QC hold."
    />
    <UiCard class="max-w-xl p-4 md:p-5">
      <form class="space-y-3.5" @submit.prevent="submit">
        <div class="space-y-1.5">
          <UiLabel for="wo">Work order</UiLabel>
          <select
            id="wo"
            v-model="workOrderId"
            class="summit-select h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
          >
            <option v-for="w in data.workOrders" :key="w.id" :value="w.id">{{ w.id }} · {{ w.product }}</option>
          </select>
        </div>
        <div class="space-y-1.5">
          <UiLabel for="tank">Source tank</UiLabel>
          <select
            id="tank"
            v-model="tankId"
            class="summit-select h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
          >
            <option v-for="t in data.tanks" :key="t.id" :value="t.id">{{ t.name }} · {{ t.contentsL }} L</option>
          </select>
        </div>
        <div class="space-y-1.5">
          <UiLabel for="litres">Actual litres</UiLabel>
          <UiInput id="litres" v-model.number="actualLitres" type="number" min="1" required class="h-10" />
        </div>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
        <UiButton type="submit" class="w-full sm:w-auto" size="lg" :disabled="saving">
          {{ saving ? 'Posting…' : 'Complete run' }}
        </UiButton>
      </form>
    </UiCard>
    <UiDialog v-model:open="gateOpen" title="Close day required" description="The prior close unit is incomplete. Close the day or ask a manager to waive.">
      <div class="flex gap-2">
        <NuxtLink to="/day-close"><UiButton>Close day</UiButton></NuxtLink>
        <UiButton variant="outline" @click="gateOpen = false">Request waive</UiButton>
      </div>
    </UiDialog>
  </div>
</template>
