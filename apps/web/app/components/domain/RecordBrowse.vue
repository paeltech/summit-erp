<script setup lang="ts">
defineProps<{
  title?: string
  href?: string
  linkLabel?: string
}>()
</script>

<template>
  <details class="group rounded-xl border border-border bg-surface/60 open:bg-card">
    <summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-muted marker:content-none hover:text-ink">
      <span>{{ title || 'Browse source records' }}</span>
      <span class="flex items-center gap-3">
        <NuxtLink
          v-if="href"
          :to="href"
          class="text-xs text-brand-gold hover:underline"
          @click.stop
        >
          {{ linkLabel || 'Open full list' }} →
        </NuxtLink>
        <span class="text-xs transition group-open:rotate-180">▾</span>
      </span>
    </summary>
    <div class="border-t border-border p-4">
      <slot />
    </div>
  </details>
</template>
