<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { queryParams } = useWorkspaceFilters('make')
const inventory = await api('/api/inventory', { query: queryParams.value })
const notes = ref('')
const submitted = ref(false)
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Tank count sheet" subtitle="Record periodic bulk reconciliation — variances route to quality review." />
    <UiCard class="p-4">
      <DomainDataTable
        :columns="[
          { key: 'name', label: 'Tank' },
          { key: 'contentsL', label: 'System (L)' },
          { key: 'usableL', label: 'Usable cap' },
        ]"
        :rows="inventory.tanks"
      />
    </UiCard>
    <UiCard class="max-w-lg p-6">
      <div class="space-y-2">
        <UiLabel for="notes">Count notes</UiLabel>
        <UiTextarea id="notes" v-model="notes" rows="4" placeholder="Operator observations…" />
      </div>
      <UiButton class="mt-4" @click="submitted = true">Submit count sheet</UiButton>
      <p v-if="submitted" class="mt-3 text-sm text-muted">Count captured locally for demo — connect to cycle-count API when live.</p>
    </UiCard>
  </div>
</template>