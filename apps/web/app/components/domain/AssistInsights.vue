<script setup lang="ts">
defineProps<{
  title?: string
  insights: string[]
}>()
</script>

<template>
  <aside
    v-if="insights?.length"
    class="rounded-lg border border-border/80 bg-canvas px-4 py-3"
    aria-label="Assistive insights"
  >
    <p class="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted">
      {{ title || 'Ops assist' }}
    </p>
    <ul class="space-y-1.5">
      <li
        v-for="(line, i) in insights"
        :key="i"
        class="flex gap-2 text-xs leading-snug text-ink"
      >
        <span class="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand-gold" aria-hidden="true" />
        <span>{{ line }}</span>
      </li>
    </ul>
  </aside>
</template>
