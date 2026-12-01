<script setup lang="ts">
import {
  BAR_GEOMETRY,
  chartTicks,
  formatChartAxisLabel,
  formatChartTick,
  insightGroupedLead,
  niceCeil,
  shouldShowBarValueLabels,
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
    subtitle?: string
    metricId?: string
    href?: string
    categories: string[]
    series: GroupedSeries[]
    xAxisLabel?: string
    yAxisLabel?: string
    unit?: string
    /** Grouped is the default for side-by-side category compare (SEN-18). */
    mode?: 'stacked' | 'grouped'
    insight?: string
    range?: string
  }>(),
  {
    xAxisLabel: 'Date',
    yAxisLabel: 'Value',
    mode: 'grouped',
  },
)

const CHART_H = BAR_GEOMETRY.height

type TipState = {
  x: number
  y: number
  title: string
  rows: { color?: string; label: string; value: string; pct?: string }[]
} | null

const tip = ref<TipState>(null)
const rootEl = ref<HTMLElement | null>(null)

const activeSeries = computed(() =>
  props.series.filter((s) => s.values.some((v) => v > 0)),
)

const hasData = computed(
  () => props.categories.length > 0 && activeSeries.value.length > 0,
)

const axisLabels = computed(() =>
  props.categories.map((cat) =>
    formatChartAxisLabel(cat, { range: props.range, allLabels: props.categories }),
  ),
)

const grandTotal = computed(() =>
  activeSeries.value.reduce((s, ser) => s + ser.values.reduce((a, b) => a + b, 0), 0),
)

const seriesTotals = computed(() =>
  activeSeries.value.map((s) => ({
    ...s,
    total: s.values.reduce((a, b) => a + b, 0),
  })),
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
const seriesCount = computed(() => Math.max(activeSeries.value.length, 1))
const showValueLabels = computed(() =>
  shouldShowBarValueLabels(props.categories.length, seriesCount.value),
)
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

function pct(part: number) {
  if (!grandTotal.value) return 0
  return Math.round((part / grandTotal.value) * 100)
}

function showCategoryTip(e: MouseEvent, catIdx: number) {
  const root = rootEl.value
  if (!root) return
  const rect = root.getBoundingClientRect()
  const catTotal = activeSeries.value.reduce((s, ser) => s + (ser.values[catIdx] || 0), 0)
  tip.value = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
    title: axisLabels.value[catIdx] || props.categories[catIdx] || '',
    rows: activeSeries.value
      .map((s) => {
        const value = s.values[catIdx] || 0
        return {
          color: s.color,
          label: s.label,
          value: `${formatChartTick(value)}${props.unit ? ` ${props.unit}` : ''}`,
          pct: catTotal ? `${Math.round((value / catTotal) * 100)}%` : '0%',
        }
      })
      .filter((r) => r.value !== `0${props.unit ? ` ${props.unit}` : ''}`),
  }
}

function hideTip() {
  tip.value = null
}
</script>

<template>
  <ChartsChartFrame
    :title="title"
    :subtitle="subtitle || (mode === 'grouped' ? 'Side-by-side category compare' : 'Stacked mix over time')"
    :metric-id="metricId"
    :href="href"
    :total="hasData ? grandTotal : undefined"
    :total-label="hasData ? `Total${unit ? ` (${unit})` : ''}` : undefined"
    icon="chart"
    :empty="!hasData"
    empty-text="No multi-series values in this period — post receipts across categories to populate."
  >
    <div ref="rootEl" class="relative space-y-3">
      <ChartsChartTip
        :visible="!!tip"
        :x="tip?.x"
        :y="tip?.y"
        :title="tip?.title"
        :rows="tip?.rows"
      />

      <p class="text-[11px] font-medium text-muted">{{ yAxisLabel }}{{ unit ? ` (${unit})` : '' }}</p>
      <div class="flex gap-2">
        <div
          class="flex w-11 shrink-0 flex-col justify-between pb-7 text-right text-[10px] tabular-nums text-muted"
          :style="{ height: `${CHART_H}px` }"
        >
          <span v-for="(t, i) in ticks" :key="i">{{ formatChartTick(t) }}</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="relative" :style="{ height: `${CHART_H}px` }">
            <div class="pointer-events-none absolute inset-0 flex flex-col justify-between">
              <div v-for="i in 3" :key="i" class="border-t border-border/70" :class="i === 3 ? '' : 'border-dashed'" />
            </div>

            <div v-if="mode === 'stacked'" class="relative flex h-full items-end gap-2.5 px-1">
              <div
                v-for="(cat, catIdx) in categories"
                :key="cat"
                class="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                @mousemove="showCategoryTip($event, catIdx)"
                @mouseleave="hideTip"
              >
                <div
                  class="flex w-full flex-col-reverse overflow-hidden rounded-t-md"
                  :style="{ maxWidth: `${BAR_GEOMETRY.stackedMaxWidthPx}px` }"
                >
                  <div
                    v-for="seg in stackSegments(catIdx)"
                    :key="`${cat}-${seg.id}`"
                    class="w-full"
                    :style="{ height: `${barHeight(seg.value)}px`, backgroundColor: seg.color }"
                  />
                </div>
              </div>
            </div>

            <div v-else class="relative flex h-full items-end gap-2.5 px-1">
              <div
                v-for="(cat, catIdx) in categories"
                :key="cat"
                class="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                @mousemove="showCategoryTip($event, catIdx)"
                @mouseleave="hideTip"
              >
                <span
                  v-if="showValueLabels && activeSeries[0]"
                  class="text-[10px] font-semibold tabular-nums text-ink"
                >{{ formatChartTick(activeSeries[0].values[catIdx] || 0) }}</span>
                <div class="flex w-full items-end justify-center gap-0.5">
                  <div
                    v-for="s in activeSeries"
                    :key="`${cat}-${s.id}`"
                    class="flex-1 rounded-t-sm"
                    :style="{
                      height: `${barHeight(s.values[catIdx] || 0)}px`,
                      backgroundColor: s.color,
                      minWidth: `${BAR_GEOMETRY.groupedBarMinWidthPx}px`,
                      maxWidth: `${BAR_GEOMETRY.groupedBarMaxWidthPx}px`,
                    }"
                  />
                </div>
              </div>
            </div>
          </div>
          <div class="mt-2 flex gap-2.5 border-t border-border pt-2">
            <span
              v-for="(label, i) in axisLabels"
              :key="`x-${categories[i]}`"
              class="min-w-0 flex-1 truncate text-center text-[11px] font-medium text-ink"
              :title="categories[i]"
            >
              {{ label }}
            </span>
          </div>
          <p class="mt-1 text-center text-[11px] font-medium text-muted">{{ xAxisLabel }}</p>
        </div>
      </div>

      <ul class="space-y-1.5">
        <li
          v-for="s in seriesTotals"
          :key="s.id"
          class="flex items-center gap-2 rounded-md border border-border bg-shell/70 px-2.5 py-1.5 text-xs"
        >
          <span class="h-4 w-1 shrink-0 rounded-full" :style="{ backgroundColor: s.color }" />
          <span class="min-w-0 flex-1 truncate font-medium text-ink">{{ s.label }}</span>
          <span class="font-semibold tabular-nums text-ink">{{ formatChartTick(s.total) }}</span>
          <span class="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-accent-foreground">
            {{ pct(s.total) }}%
          </span>
        </li>
      </ul>

      <p v-if="autoInsight" class="rounded-md border border-border bg-shell px-2.5 py-1.5 text-[11px] leading-snug text-ink">
        <span class="font-semibold text-brand-gold">Insight · </span>{{ autoInsight }}
      </p>
    </div>
  </ChartsChartFrame>
</template>
