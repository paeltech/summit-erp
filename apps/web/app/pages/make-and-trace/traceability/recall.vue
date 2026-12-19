<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const lotId = ref('IL-2610-018')
const scope = ref('')
const { queryParams } = useWorkspaceFilters('make')
const data = await api('/api/traceability', { query: { ...queryParams.value, q: lotId.value } })
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Affected scope" subtitle="Identify downstream exposure for a held or suspect lot." />
    <UiCard class="p-4">
      <div class="space-y-2">
        <UiLabel for="lot">Focus lot</UiLabel>
        <UiInput id="lot" v-model="lotId" />
        <UiLabel for="scope">Containment notes</UiLabel>
        <UiTextarea id="scope" v-model="scope" rows="3" placeholder="Shipments, WIP tanks, retained samples…" />
        <NuxtLink :to="`/make-and-trace/traceability?q=${lotId}`"><UiButton variant="outline">Refresh genealogy</UiButton></NuxtLink>
      </div>
    </UiCard>
    <UiCard class="p-4">
      <h3 class="mb-3 text-sm font-medium">Genealogy for {{ lotId }}</h3>
      <ul class="space-y-2 text-sm">
        <li v-for="node in data.genealogy" :key="node.label" class="flex justify-between border-b border-border py-2">
          <span class="text-muted">{{ node.label }}</span>
          <span class="font-medium">{{ node.value }}</span>
        </li>
      </ul>
    </UiCard>
  </div>
</template>