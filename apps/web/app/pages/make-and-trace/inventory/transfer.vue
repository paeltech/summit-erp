<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const inventory = await api('/api/inventory')
const eligibleLots = computed(() => inventory.stock.filter((l) => ['Released', 'Partially Released'].includes(l.qcStatus)))
const lotId = ref(eligibleLots.value[0]?.id || inventory.stock[0]?.id || '')
const tankId = ref(inventory.tanks[0]?.id || '')
const litres = ref(500)
const error = ref('')
const saving = ref(false)

async function submit() {
  error.value = ''
  saving.value = true
  try {
    await api('/api/inventory/transfer', {
      method: 'POST',
      body: {
        lotId: lotId.value,
        tankId: tankId.value,
        litres: litres.value,
        idempotencyKey: `xfer-${Date.now()}`,
      },
    })
    await navigateTo('/make-and-trace/inventory')
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Transfer blocked'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Tank transfer" subtitle="Move released bulk from incoming lot to a production tank." />
    <UiCard class="max-w-lg p-6">
      <form class="space-y-4" @submit.prevent="submit">
        <div class="space-y-2">
          <UiLabel for="lot">Incoming lot</UiLabel>
          <select id="lot" v-model="lotId" class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
            <option v-for="l in inventory.stock" :key="l.id" :value="l.id">{{ l.id }} · {{ l.product }} ({{ l.available }} L avail)</option>
          </select>
        </div>
        <div class="space-y-2">
          <UiLabel for="tank">Destination tank</UiLabel>
          <select id="tank" v-model="tankId" class="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm">
            <option v-for="t in inventory.tanks" :key="t.id" :value="t.id">{{ t.name }} ({{ t.headroomL }} L headroom)</option>
          </select>
        </div>
        <div class="space-y-2">
          <UiLabel for="litres">Litres</UiLabel>
          <UiInput id="litres" v-model.number="litres" type="number" min="1" required />
        </div>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
        <UiButton type="submit" :disabled="saving">{{ saving ? 'Transferring…' : 'Post transfer' }}</UiButton>
      </form>
    </UiCard>
  </div>
</template>