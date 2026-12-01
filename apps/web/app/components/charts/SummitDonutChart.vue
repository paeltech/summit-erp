<script setup lang="ts">
import { insightHoldRate, paletteColor } from '../../../lib/chart-format'

const props = defineProps<{
  title?: string
  subtitle?: string
  data: { label: string; value: number; color?: string }[]
  href?: string
  metricId?: string
  insight?: string
  totalLabel?: string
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
  <ChartsChartFrame
    :title="title"
    :subtitle="subtitle || 'Status mix at a glance'"
    :metric-id="metricId"
    :href="href"
    :total="rawTotal > 0 ? rawTotal : undefined"
    :total-label="rawTotal > 0 ? (totalLabel || 'Total') : undefined"
    icon="quality"
    :empty="!data.length || rawTotal <= 0"
    empty-text="No lot status mix yet — release or hold lots to populate QC mix."
  >
    <div class="space-y-3">
      <div class="flex items-center gap-5">
        <div class="relative size-36 shrink-0">
          <svg viewBox="0 0 42 42" class="size-full -rotate-90">
            <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--color-border)" stroke-width="5" />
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
          </svg>
          <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p class="text-lg font-semibold tabular-nums leading-none text-ink">{{ rawTotal }}</p>
            <p class="mt-1 text-[10px] font-medium uppercase tracking-wide text-muted">
              {{ totalLabel || 'lots' }}
            </p>
          </div>
        </div>
        <ul class="min-w-0 flex-1 space-y-1.5">
          <li
            v-for="seg in segments"
            :key="seg.label"
            class="flex items-center gap-2 rounded-md border border-border bg-shell/60 px-2 py-1.5 text-sm"
          >
            <span class="size-2.5 shrink-0 rounded-full" :style="{ backgroundColor: seg.color }" />
            <span class="min-w-0 flex-1 truncate font-medium text-ink">{{ seg.label }}</span>
            <span class="font-semibold tabular-nums text-ink">{{ seg.value }}</span>
            <span class="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted">
              {{ Math.round(seg.pct) }}%
            </span>
          </li>
        </ul>
      </div>
      <p v-if="autoInsight" class="rounded-md border border-border bg-shell px-2.5 py-1.5 text-[11px] leading-snug text-ink">
        <span class="font-semibold text-muted">Insight · </span>{{ autoInsight }}
      </p>
    </div>
  </ChartsChartFrame>
</template>
