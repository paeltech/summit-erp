<script setup lang="ts">
export type ChartTipRow = {
  color?: string
  label: string
  value: string
  pct?: string
}

defineProps<{
  title?: string
  rows?: ChartTipRow[]
  x?: number
  y?: number
  visible?: boolean
}>()
</script>

<template>
  <div
    v-if="visible && rows?.length"
    class="pointer-events-none absolute z-30 min-w-[9.5rem] -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-md border border-border bg-surface px-2.5 py-2 shadow-[0_8px_24px_rgba(20,24,29,0.12)]"
    :style="{ left: `${x || 0}px`, top: `${y || 0}px` }"
  >
    <p v-if="title" class="mb-1.5 text-[11px] font-semibold text-ink">{{ title }}</p>
    <ul class="space-y-1">
      <li v-for="(row, i) in rows" :key="`${row.label}-${i}`" class="flex items-center gap-2 text-[11px]">
        <span
          v-if="row.color"
          class="size-2 shrink-0 rounded-sm"
          :style="{ backgroundColor: row.color }"
        />
        <span class="min-w-0 flex-1 truncate text-muted">{{ row.label }}</span>
        <span class="font-semibold tabular-nums text-ink">{{ row.value }}</span>
        <span v-if="row.pct" class="tabular-nums text-brand-gold">{{ row.pct }}</span>
      </li>
    </ul>
  </div>
</template>
