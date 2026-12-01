<script setup lang="ts">
withDefaults(
  defineProps<{
    label?: string
    rows?: number
  }>(),
  { label: 'Loading…', rows: 3 },
)
</script>

<template>
  <div class="space-y-3" role="status" :aria-label="label">
    <div class="h-4 w-40 animate-pulse rounded bg-secondary" />
    <div
      v-for="i in rows"
      :key="i"
      class="h-16 animate-pulse rounded-lg bg-secondary/70"
      :style="{ animationDelay: `${i * 60}ms` }"
    />
    <p class="sr-only">{{ label }}</p>
  </div>
</template>
