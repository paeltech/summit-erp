<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'shopfloor' })
const data = await api('/api/production')
const workOrderId = ref(data.workOrders[0]?.id || '')
const tankId = ref(data.tanks[0]?.id || '')
const actualLitres = ref(500)
const error = ref('')
const saving = ref(false)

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
    error.value = e instanceof Error ? e.message : 'Execution failed'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UiCard class="p-6">
    <h1 class="text-xl font-medium">Execute work order</h1>
    <p class="mt-1 text-sm text-muted">Draw bulk from staging tank and post finished lot on QC hold.</p>
    <form class="mt-6 space-y-4" @submit.prevent="submit">
      <div class="space-y-2">
        <UiLabel for="wo">Work order</UiLabel>
        <select id="wo" v-model="workOrderId" class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
          <option v-for="w in data.workOrders" :key="w.id" :value="w.id">{{ w.id }} · {{ w.product }}</option>
        </select>
      </div>
      <div class="space-y-2">
        <UiLabel for="tank">Source tank</UiLabel>
        <select id="tank" v-model="tankId" class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
          <option v-for="t in data.tanks" :key="t.id" :value="t.id">{{ t.name }} · {{ t.contentsL }} L</option>
        </select>
      </div>
      <div class="space-y-2">
        <UiLabel for="litres">Actual litres</UiLabel>
        <UiInput id="litres" v-model.number="actualLitres" type="number" min="1" required />
      </div>
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <UiButton type="submit" class="w-full" size="lg" :disabled="saving">{{ saving ? 'Posting…' : 'Complete run' }}</UiButton>
    </form>
  </UiCard>
</template>