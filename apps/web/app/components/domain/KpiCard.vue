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
    class="block rounded-xl border border-border bg-card p-4 shadow-sm transition hover:border-brand-gold/40"
  >
    <p class="text-xs text-muted">{{ label }}</p>
    <p class="mt-2 text-[25px] font-medium tracking-tight text-ink">
      {{ typeof value === 'number' ? formatNumber(value) : value }}<span v-if="suffix" class="text-base text-muted">{{ suffix }}</span>
    </p>
    <p v-if="delta" class="mt-1 text-xs text-muted">{{ delta }}</p>
  </NuxtLink>
  <div v-else class="rounded-xl border border-border bg-card p-4 shadow-sm">
    <p class="text-xs text-muted">{{ label }}</p>
    <p class="mt-2 text-[25px] font-medium tracking-tight text-ink">
      {{ typeof value === 'number' ? formatNumber(value) : value }}<span v-if="suffix" class="text-base text-muted">{{ suffix }}</span>
    </p>
    <p v-if="delta" class="mt-1 text-xs text-muted">{{ delta }}</p>
  </div>
</template>
