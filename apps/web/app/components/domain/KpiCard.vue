<script setup lang="ts">
import { formatNumber } from '../../../lib/utils'
import { iconForKpi } from '~/utils/icons'

const props = defineProps<{
  label: string
  value: number | string
  delta?: string
  href?: string
  suffix?: string
}>()

const icon = computed(() => iconForKpi(props.label))
</script>

<template>
  <NuxtLink
    v-if="href"
    :to="href"
    class="kpi-tile block rounded-lg border border-border border-l-[3px] border-l-brand-gold bg-surface px-3 py-2.5 shadow-[var(--shadow-shell)]"
  >
    <div class="flex items-start justify-between gap-2">
      <p class="text-[11px] font-medium uppercase tracking-[0.04em] text-muted">{{ label }}</p>
      <span class="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-accent text-brand-gold">
        <DomainIcon :name="icon" class="size-3.5" />
      </span>
    </div>
    <p class="mt-1.5 text-[22px] font-semibold leading-none tracking-tight text-ink">
      {{ typeof value === 'number' ? formatNumber(value) : value }}<span
        v-if="suffix"
        class="ml-0.5 text-sm font-medium text-muted"
      >{{ suffix }}</span>
    </p>
    <p v-if="delta" class="mt-1.5 truncate text-[11px] text-brand-gold/90">{{ delta }}</p>
  </NuxtLink>
  <div v-else class="rounded-lg border border-border border-l-[3px] border-l-brand-gold bg-surface px-3 py-2.5 shadow-[var(--shadow-shell)]">
    <div class="flex items-start justify-between gap-2">
      <p class="text-[11px] font-medium uppercase tracking-[0.04em] text-muted">{{ label }}</p>
      <span class="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-accent text-brand-gold">
        <DomainIcon :name="icon" class="size-3.5" />
      </span>
    </div>
    <p class="mt-1.5 text-[22px] font-semibold leading-none tracking-tight text-ink">
      {{ typeof value === 'number' ? formatNumber(value) : value }}<span
        v-if="suffix"
        class="ml-0.5 text-sm font-medium text-muted"
      >{{ suffix }}</span>
    </p>
    <p v-if="delta" class="mt-1.5 truncate text-[11px] text-brand-gold/90">{{ delta }}</p>
  </div>
</template>
