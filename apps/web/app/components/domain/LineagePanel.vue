<script setup lang="ts">
const props = defineProps<{
  sourceType: string
  sourceId: string
  title?: string
}>()

const { data, pending, error, refresh } = await useAsyncData(
  () => `lineage-${props.sourceType}-${props.sourceId}`,
  () =>
    $fetch<{
      count: number
      events: { id: string; at: string; actorName: string; summary: string; type: string }[]
    }>(`/api/lineage/${props.sourceType}/${props.sourceId}`),
  { watch: [() => props.sourceType, () => props.sourceId] },
)
</script>

<template>
  <details class="group rounded-lg border border-border bg-surface">
    <summary
      class="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-muted marker:content-none hover:text-ink"
    >
      <span>{{ title || 'Event lineage' }}</span>
      <span class="text-xs tabular-nums">{{ data?.count ?? 0 }} events</span>
    </summary>
    <div class="border-t border-border px-4 py-3">
      <div v-if="pending" class="text-xs text-muted">Loading lineage…</div>
      <div v-else-if="error" class="text-xs text-status-danger-fg">
        Could not load lineage.
        <button class="ml-2 underline" type="button" @click="refresh()">Retry</button>
      </div>
      <ul v-else-if="data?.events?.length" class="space-y-2">
        <li v-for="ev in data.events" :key="ev.id" class="text-xs leading-snug">
          <p class="font-medium text-ink">{{ ev.summary }}</p>
          <p class="text-muted">
            {{ new Date(ev.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) }}
            · {{ ev.actorName }}
          </p>
        </li>
      </ul>
      <p v-else class="text-xs text-muted">No journal events linked to this record yet.</p>
    </div>
  </details>
</template>