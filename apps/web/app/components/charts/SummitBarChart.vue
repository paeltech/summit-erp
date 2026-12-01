<script setup lang="ts">
import {
  chartTicks,
  formatChartTick,
  insightConcentration,
  insightTopCategory,
  niceCeil,
} from '../../../lib/chart-format'

const props = withDefaults(
  defineProps<{
    title?: string
    data: { label: string; value: number; color?: string }[]
    href?: string
    metricId?: string
    unit?: string
    xAxisLabel?: string
    yAxisLabel?: string
    insight?: string
  }>(),
  {
    xAxisLabel: 'Category',
    yAxisLabel: 'Value',
  },
)

const CHART_H = 180

const points = computed(() => props.data || [])
const hasData = computed(() => points.value.some((d) => d.value > 0))
const domainMax = computed(() => niceCeil(Math.max(...points.value.map((d) => d.value), 1)))
const ticks = computed(() => chartTicks(domainMax.value))
const autoInsight = computed(() => {
  if (props.insight) return props.insight
  if (!hasData.value) return ''
  return points.value.length >= 3
    ? insightConcentration(points.value, props.unit)
    : insightTopCategory(points.value, props.unit)
})

function barHeight(value: number) {
  if (!value) return 0
  return Math.max(Math.round((value / domainMax.value) * CHART_H), 10)
}
</script>

<template>
  <section class="rounded-lg border border-border bg-surface p-3 shadow-[var(--shadow-shell)]">
    <div class="mb-2 flex items-center justify-between gap-2">
      <div>
        <h3 v-if="title" class="font-display text-[13px] font-semibold tracking-tight text-ink">{{ title }}</h3>
        <p v-if="metricId" class="text-[11px] text-muted">Metric · {{ metricId }}</p>
      </div>
      <NuxtLink v-if="href" :to="href" class="text-[11px] font-semibold text-brand-gold hover:underline">Source</NuxtLink>
    </div>
    <div v-if="!points.length || !hasData" class="flex h-56 items-center justify-center text-sm text-muted">
      No values in this period — adjust filters or post source records.
    </div>
    <div v-else class="space-y-2">
      <p class="text-[11px] font-medium text-muted">{{ yAxisLabel }}{{ unit ? ` (${unit})` : '' }}</p>
      <div class="flex gap-2">
        <div
          class="flex w-12 shrink-0 flex-col justify-between pb-7 text-right text-[10px] tabular-nums text-muted"
          :style="{ height: `${CHART_H}px` }"
        >
          <span v-for="(t, i) in ticks" :key="i">{{ formatChartTick(t) }}</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="relative" :style="{ height: `${CHART_H}px` }">
            <div class="pointer-events-none absolute inset-0 flex flex-col justify-between">
              <div v-for="i in 3" :key="i" class="border-t border-border/70" :class="i === 3 ? '' : 'border-dashed'" />
            </div>
            <div class="relative flex h-full items-end gap-3 px-1">
              <div
                v-for="item in points"
                :key="item.label"
                class="flex h-full min-w-[3rem] flex-1 flex-col items-center justify-end gap-1"
              >
                <span class="text-[10px] font-semibold tabular-nums text-ink">{{ formatChartTick(item.value) }}</span>
                <div
                  class="w-full max-w-[64px] rounded-t-md shadow-sm transition-[height] duration-300"
                  :style="{
                    height: `${barHeight(item.value)}px`,
                    backgroundColor: item.color || 'var(--color-chart-1)',
                    minHeight: item.value > 0 ? '10px' : '0',
                  }"
                  :title="`${item.label}: ${item.value}${unit ? ` ${unit}` : ''}`"
                />
              </div>
            </div>
          </div>
          <div class="mt-2 flex gap-3 border-t border-border pt-2">
            <span
              v-for="item in points"
              :key="`x-${item.label}`"
              class="min-w-[3rem] flex-1 text-center text-[11px] font-medium leading-tight text-ink"
              :title="item.label"
            >
              {{ item.label }}
            </span>
          </div>
          <p class="mt-1 text-center text-[11px] font-medium text-muted">{{ xAxisLabel }}</p>
        </div>
      </div>
      <p v-if="autoInsight" class="rounded-md bg-secondary/60 px-2.5 py-1.5 text-[11px] leading-snug text-ink">
        <span class="font-medium text-muted">Decision · </span>{{ autoInsight }}
      </p>
    </div>
  </section>
</template>
