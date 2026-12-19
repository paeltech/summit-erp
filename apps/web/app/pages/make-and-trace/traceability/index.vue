<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const q = ref('')
const { queryParams } = useWorkspaceFilters('make')
const data = ref<{
  query: string
  results: { type: string; id: string; detail: string; href?: string; date?: string }[]
  genealogy: { label: string; value: string }[]
} | null>(null)

async function search() {
  data.value = await api('/api/traceability', { query: { ...queryParams.value, q: q.value } })
}

onMounted(search)
watch(q, () => search())
watch(queryParams, () => search())
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Lot search & genealogy"
      subtitle="Search receipts, lots, and finished output — drill to source records."
    >
      <template #actions>
        <NuxtLink to="/make-and-trace/traceability/recall"><UiButton variant="outline">Recall drill</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>
    <UiCard class="p-4">
      <div class="space-y-2">
        <UiLabel for="q">Search</UiLabel>
        <UiInput id="q" v-model="q" placeholder="GRN, lot ID, supplier lot, work order…" />
      </div>
    </UiCard>
    <div v-if="data" class="grid gap-4 lg:grid-cols-2">
      <UiCard class="p-4">
        <h3 class="mb-3 text-sm font-medium">Matches</h3>
        <DomainDataTable
          :columns="[
            { key: 'id', label: 'Record' },
            { key: 'date', label: 'Date' },
            { key: 'type', label: 'Type' },
            { key: 'detail', label: 'Detail' },
          ]"
          :rows="data.results"
          :row-link="(row) => (row.href ? String(row.href) : '')"
        />
      </UiCard>
      <UiCard class="p-4">
        <h3 class="mb-3 text-sm font-medium">Genealogy</h3>
        <ul v-if="data.genealogy.length" class="space-y-2 text-sm">
          <li v-for="node in data.genealogy" :key="node.label" class="flex justify-between border-b border-border py-2 last:border-0">
            <span class="text-muted">{{ node.label }}</span>
            <span class="font-medium">{{ node.value }}</span>
          </li>
        </ul>
        <p v-else class="text-sm text-muted">Enter a lot or GRN id to build genealogy.</p>
      </UiCard>
    </div>
  </div>
</template>