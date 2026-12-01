<script setup lang="ts">
import { formatNumber } from '../../../lib/utils'

defineProps<{
  label: string
  value: number | string
  delta?: string
  href?: string
  suffix?: string
}>()
</script>

<template>
  <NuxtLink
    v-if="href"
    :to="href"
    class="kpi-tile block rounded-lg border border-border bg-surface px-3 py-2.5 shadow-[var(--shadow-shell)]"
  >
    <p class="text-[11px] font-medium uppercase tracking-[0.04em] text-muted">{{ label }}</p>
    <p class="mt-1 font-display text-[22px] font-semibold leading-none tracking-tight text-ink">
      {{ typeof value === 'number' ? formatNumber(value) : value }}<span
        v-if="suffix"
        class="ml-0.5 text-sm font-medium text-muted"
      >{{ suffix }}</span>
    </p>
    <p v-if="delta" class="mt-1.5 truncate text-[11px] text-muted">{{ delta }}</p>
  </NuxtLink>
  <div v-else class="rounded-lg border border-border bg-surface px-3 py-2.5 shadow-[var(--shadow-shell)]">
    <p class="text-[11px] font-medium uppercase tracking-[0.04em] text-muted">{{ label }}</p>
    <p class="mt-1 font-display text-[22px] font-semibold leading-none tracking-tight text-ink">
      {{ typeof value === 'number' ? formatNumber(value) : value }}<span
        v-if="suffix"
        class="ml-0.5 text-sm font-medium text-muted"
      >{{ suffix }}</span>
    </p>
    <p v-if="delta" class="mt-1.5 truncate text-[11px] text-muted">{{ delta }}</p>
  </div>
</template>
