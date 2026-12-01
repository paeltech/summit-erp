<script setup lang="ts">
import { insightHoldRate, paletteColor } from '../../../lib/chart-format'

const props = defineProps<{
  title?: string
  data: { label: string; value: number; color?: string }[]
  href?: string
  metricId?: string
  insight?: string
}>()

const rawTotal = computed(() => props.data.reduce((s, d) => s + d.value, 0))
const total = computed(() => rawTotal.value || 1)
const segments = computed(() => {
  let offset = 0
  return props.data.map((d, i) => {
    const pct = (d.value / total.value) * 100
    const seg = {
      ...d,
      pct,
      dash: `${pct} ${100 - pct}`,
      offset: 25 - offset,
      color: d.color || paletteColor(i),
    }
    offset += pct
    return seg
  })
})

const autoInsight = computed(() => {
  if (props.insight) return props.insight
  if (/qc|hold|lot/i.test(`${props.title || ''} ${props.metricId || ''}`)) {
    return insightHoldRate(props.data)
  }
  const top = [...segments.value].sort((a, b) => b.value - a.value)[0]
  if (!top) return ''
  return `${top.label} is ${Math.round(top.pct)}% of the mix (${top.value} of ${rawTotal.value}).`
})
</script>

<template>
  <UiCard class="p-3">
    <div class="mb-4 flex items-center justify-between gap-2">
      <div>
        <h3 v-if="title" class="font-display text-[13px] font-semibold tracking-tight text-ink">{{ title }}</h3>
        <p v-if="metricId" class="text-xs text-muted">Metric · {{ metricId }}</p>
      </div>
      <NuxtLink v-if="href" :to="href" class="text-xs text-brand-gold hover:underline">View source</NuxtLink>
    </div>
    <div v-if="!data.length || rawTotal <= 0" class="flex h-36 items-center justify-center text-sm text-muted">
      No lot status mix yet — release or hold lots to populate QC mix.
    </div>
    <div v-else class="space-y-3">
      <div class="flex items-center gap-6">
        <svg viewBox="0 0 42 42" class="size-36 shrink-0">
          <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--color-line)" stroke-width="5" />
          <circle
            v-for="seg in segments"
            :key="seg.label"
            cx="21"
            cy="21"
            r="15.915"
            fill="transparent"
            :stroke="seg.color"
            stroke-width="5"
            stroke-linecap="butt"
            :stroke-dasharray="seg.dash"
            :stroke-dashoffset="seg.offset"
          />
          <text x="21" y="20.5" text-anchor="middle" class="fill-ink text-[6px] font-semibold">{{ rawTotal }}</text>
          <text x="21" y="25" text-anchor="middle" class="fill-muted text-[3px]">lots</text>
        </svg>
        <ul class="min-w-0 flex-1 space-y-2.5 text-sm">
          <li v-for="seg in segments" :key="seg.label" class="flex items-center gap-2">
            <span class="size-3 shrink-0 rounded-sm ring-1 ring-black/5" :style="{ backgroundColor: seg.color }" />
            <span class="truncate font-medium text-ink">{{ seg.label }}</span>
            <span class="ml-auto shrink-0 tabular-nums text-muted">{{ Math.round(seg.pct) }}%</span>
            <span class="w-8 shrink-0 text-right font-semibold tabular-nums">{{ seg.value }}</span>
          </li>
        </ul>
      </div>
      <p v-if="autoInsight" class="rounded-md bg-secondary/70 px-2.5 py-1.5 text-[11px] leading-snug text-ink">
        <span class="font-medium text-muted">Insight · </span>{{ autoInsight }}
      </p>
    </div>
  </UiCard>
</template>
