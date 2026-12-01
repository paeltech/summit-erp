<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const route = useRoute()
const data = await api('/api/quality')
const inspection = computed(() => data.inspections.find((i) => i.id === route.params.id))
const alcohol = ref(12.5)
const ph = ref(3.4)
const disposition = ref<'Released' | 'Rejected' | 'Held' | 'Rework'>('Released')
const scopedQty = ref(995)
const error = ref('')
const saving = ref(false)

watch(
  inspection,
  (ins) => {
    if (ins && data.workbench) {
      const row = data.workbench.find((w) => w.id === ins.id)
      if (row?.physical) scopedQty.value = row.physical
    }
  },
  { immediate: true },
)

async function submit() {
  if (!inspection.value) return
  error.value = ''
  saving.value = true
  try {
    await api('/api/quality/disposition', {
      method: 'POST',
      body: {
        inspectionId: inspection.value.id,
        disposition: disposition.value,
        scopedQty: scopedQty.value,
        results: { alcohol: alcohol.value, ph: ph.value },
        idempotencyKey: `disp-${inspection.value.id}-${Date.now()}`,
      },
    })
    await navigateTo('/make-and-trace/quality')
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Disposition failed'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div v-if="inspection" class="space-y-6">
    <DomainPageHeader
      :entity-label="inspection.id"
      :title="inspection.id"
      :subtitle="`Lot ${inspection.lotId} · ${inspection.product}`"
    />
    <UiCard class="max-w-xl p-6">
      <form class="space-y-4" @submit.prevent="submit">
        <h3 class="text-sm font-medium">Record results</h3>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-2">
            <UiLabel for="alcohol">Alcohol %</UiLabel>
            <UiInput id="alcohol" v-model.number="alcohol" type="number" step="0.1" />
          </div>
          <div class="space-y-2">
            <UiLabel for="ph">pH</UiLabel>
            <UiInput id="ph" v-model.number="ph" type="number" step="0.1" />
          </div>
        </div>
        <div class="space-y-4 border-t border-border pt-4">
          <h3 class="text-sm font-medium">Scoped disposition</h3>
          <div class="space-y-2">
            <UiLabel for="disp">Disposition</UiLabel>
            <select id="disp" v-model="disposition" class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
              <option value="Released">Released</option>
              <option value="Rejected">Rejected</option>
              <option value="Held">Held</option>
              <option value="Rework">Rework</option>
            </select>
          </div>
          <div class="space-y-2">
            <UiLabel for="qty">Scoped quantity (L or units)</UiLabel>
            <UiInput id="qty" v-model.number="scopedQty" type="number" min="0" required />
          </div>
        </div>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
        <UiButton type="submit" :disabled="saving">{{ saving ? 'Posting…' : 'Post disposition' }}</UiButton>
      </form>
    </UiCard>
  </div>
  <p v-else class="text-muted">Inspection not found.</p>
</template>