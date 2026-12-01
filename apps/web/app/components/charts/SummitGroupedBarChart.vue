<script setup lang="ts">
import {
  chartTicks,
  formatChartTick,
  insightGroupedLead,
  niceCeil,
} from '../../../lib/chart-format'

export type GroupedSeries = {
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
    series: GroupedSeries[]
    xAxisLabel?: string
    yAxisLabel?: string
    unit?: string
    /** Stacked is clearer for multi-category spend; grouped for side-by-side compare. */
    mode?: 'stacked' | 'grouped'
    insight?: string
  }>(),
  {
    xAxisLabel: 'Date',
    yAxisLabel: 'Value',
    mode: 'stacked',
  },
)

const CHART_H = 180

const activeSeries = computed(() =>
  props.series.filter((s) => s.values.some((v) => v > 0)),
)

const hasData = computed(
  () => props.categories.length > 0 && activeSeries.value.length > 0,
)

const domainMax = computed(() => {
  if (props.mode === 'stacked') {
    const stacks = props.categories.map((_, i) =>
      activeSeries.value.reduce((s, ser) => s + (ser.values[i] || 0), 0),
    )
    return niceCeil(Math.max(...stacks, 1))
  }
  const all = activeSeries.value.flatMap((s) => s.values)
  return niceCeil(Math.max(...all, 1))
})

const ticks = computed(() => chartTicks(domainMax.value))
const autoInsight = computed(
  () => props.insight || (hasData.value ? insightGroupedLead(activeSeries.value, props.unit) : ''),
)

function barHeight(value: number) {
  if (!value) return 0
  return Math.max(Math.round((value / domainMax.value) * CHART_H), props.mode === 'stacked' ? 3 : 6)
}

function stackSegments(catIdx: number) {
  return activeSeries.value
    .map((s) => ({
      id: s.id,
      label: s.label,
      color: s.color,
      value: s.values[catIdx] || 0,
    }))
    .filter((s) => s.value > 0)
}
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
      No multi-series values in this period — post receipts across categories to populate.
    </div>

    <div v-else class="space-y-3">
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

            <!-- Stacked: one wide column per date -->
            <div v-if="mode === 'stacked'" class="relative flex h-full items-end gap-2 px-1">
              <div
                v-for="(cat, catIdx) in categories"
                :key="cat"
                class="flex h-full min-w-[2.25rem] flex-1 flex-col items-center justify-end"
              >
                <div class="flex w-full max-w-[56px] flex-col-reverse overflow-hidden rounded-t-md shadow-sm">
                  <div
                    v-for="seg in stackSegments(catIdx)"
                    :key="`${cat}-${seg.id}`"
                    class="w-full"
                    :style="{
                      height: `${barHeight(seg.value)}px`,
                      backgroundColor: seg.color,
                    }"
                    :title="`${cat} · ${seg.label}: ${formatChartTick(seg.value)}${unit ? ` ${unit}` : ''}`"
                  />
                </div>
              </div>
            </div>

            <!-- Grouped: side-by-side with readable min width -->
            <div v-else class="relative flex h-full items-end gap-2 px-1">
              <div
                v-for="(cat, catIdx) in categories"
                :key="cat"
                class="flex h-full min-w-0 flex-1 items-end justify-center gap-1"
              >
                <div
                  v-for="s in activeSeries"
                  :key="`${cat}-${s.id}`"
                  class="min-w-[8px] flex-1 rounded-t-sm shadow-sm"
                  :style="{
                    height: `${barHeight(s.values[catIdx] || 0)}px`,
                    backgroundColor: s.color,
                    maxWidth: '18px',
                  }"
                  :title="`${cat} · ${s.label}: ${formatChartTick(s.values[catIdx] || 0)}${unit ? ` ${unit}` : ''}`"
                />
              </div>
            </div>
          </div>
          <div class="mt-2 flex gap-2 border-t border-border pt-2">
            <span
              v-for="cat in categories"
              :key="`x-${cat}`"
              class="min-w-[2.25rem] flex-1 truncate text-center text-[11px] font-medium text-ink"
            >
              {{ cat }}
            </span>
          </div>
          <p class="mt-1 text-center text-[11px] font-medium text-muted">{{ xAxisLabel }}</p>
        </div>
      </div>
      <ul class="flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink">
        <li v-for="s in activeSeries" :key="s.id" class="flex items-center gap-1.5">
          <span class="size-2.5 shrink-0 rounded-sm" :style="{ backgroundColor: s.color }" />
          <span class="text-muted">{{ s.label }}</span>
        </li>
      </ul>
      <p v-if="autoInsight" class="rounded-md bg-secondary/70 px-2.5 py-1.5 text-[11px] leading-snug text-ink">
        <span class="font-medium text-muted">Insight · </span>{{ autoInsight }}
      </p>
    </div>
  </UiCard>
</template>
