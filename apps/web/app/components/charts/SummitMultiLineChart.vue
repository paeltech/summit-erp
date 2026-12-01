<script setup lang="ts">
import { chartTicks, formatChartTick, niceCeil } from '../../../lib/chart-format'

export type LineSeries = {
  id: string
  label: string
  color: string
  values: number[]
}

const props = withDefaults(
  defineProps<{
    title?: string
    metricId?: string
    href?: string
    categories: string[]
    series: LineSeries[]
    xAxisLabel?: string
    yAxisLabel?: string
    unit?: string
  }>(),
  {
    xAxisLabel: 'Date',
    yAxisLabel: 'Value',
  },
)

const hasData = computed(
  () => props.categories.length > 0 && props.series.some((s) => s.values.some((v) => v > 0)),
)

const max = computed(() => {
  const all = props.series.flatMap((s) => s.values)
  return niceCeil(Math.max(...all, 1))
})

const ticks = computed(() => chartTicks(max.value))

const polylines = computed(() =>
  props.series.map((s) => {
    const pts = s.values
      .map((v, i) => {
        const x = props.categories.length <= 1 ? 50 : (i / (props.categories.length - 1)) * 100
        const y = 92 - (v / max.value) * 78
        return `${x},${y}`
      })
      .join(' ')
    return { ...s, points: pts }
  }),
)
</script>

<template>
  <UiCard class="p-3">
    <div class="mb-3 flex items-center justify-between gap-2">
      <div>
        <h3 v-if="title" class="font-display text-[13px] font-semibold tracking-tight text-ink">{{ title }}</h3>
        <p v-if="metricId" class="text-xs text-muted">Metric · {{ metricId }}</p>
      </div>
      <NuxtLink v-if="href" :to="href" class="text-xs text-brand-gold hover:underline">View source</NuxtLink>
    </div>

    <div v-if="!hasData" class="flex h-56 items-center justify-center text-sm text-muted">
      Multi-series trend will appear once dated postings accumulate.
    </div>

    <div v-else class="space-y-3">
      <p class="text-[11px] font-medium text-muted">{{ yAxisLabel }}{{ unit ? ` (${unit})` : '' }}</p>
      <div class="flex gap-2">
        <div class="flex w-11 shrink-0 flex-col justify-between pb-6 text-right text-[10px] tabular-nums text-muted" style="height: 12rem">
          <span v-for="(t, i) in ticks" :key="i">{{ formatChartTick(t) }}</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="relative h-48">
            <div class="pointer-events-none absolute inset-0 flex flex-col justify-between">
              <div v-for="i in 3" :key="i" class="border-t border-border/70" :class="i === 3 ? '' : 'border-dashed'" />
            </div>
            <svg viewBox="0 0 100 100" class="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none">
              <polyline
                v-for="s in polylines"
                :key="s.id"
                fill="none"
                :stroke="s.color"
                stroke-width="2.2"
                stroke-linejoin="round"
                stroke-linecap="round"
                :points="s.points"
                vector-effect="non-scaling-stroke"
              />
            </svg>
          </div>
          <div class="mt-2 flex gap-1 border-t border-border pt-2">
            <span
              v-for="cat in categories"
              :key="cat"
              class="min-w-0 flex-1 truncate text-center text-[11px] text-muted"
            >
              {{ cat }}
            </span>
          </div>
          <p class="mt-1 text-center text-[11px] font-medium text-muted">{{ xAxisLabel }}</p>
        </div>
      </div>
      <ul class="flex flex-wrap gap-3 text-xs text-muted">
        <li v-for="s in series" :key="s.id" class="flex items-center gap-1.5">
          <span class="size-2.5 rounded-full" :style="{ backgroundColor: s.color }" />
          {{ s.label }}
        </li>
      </ul>
    </div>
  </UiCard>
</template>
