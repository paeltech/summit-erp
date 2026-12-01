<script setup lang="ts">
import {
  chartTicks,
  formatChartAxisLabel,
  formatChartTick,
  insightGroupedLead,
  niceCeil,
} from '../../../lib/chart-format'

export type LineSeries = {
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
    series: LineSeries[]
    xAxisLabel?: string
    yAxisLabel?: string
    unit?: string
    range?: string
  }>(),
  {
    xAxisLabel: 'Date',
    yAxisLabel: 'Value',
  },
)

type TipState = {
  x: number
  y: number
  title: string
  rows: { color?: string; label: string; value: string; pct?: string }[]
} | null

const tip = ref<TipState>(null)
const rootEl = ref<HTMLElement | null>(null)
const hoverIdx = ref<number | null>(null)

const hasData = computed(
  () => props.categories.length > 0 && props.series.some((s) => s.values.some((v) => v > 0)),
)

const axisLabels = computed(() =>
  props.categories.map((cat) =>
    formatChartAxisLabel(cat, { range: props.range, allLabels: props.categories }),
  ),
)

const max = computed(() => {
  const all = props.series.flatMap((s) => s.values)
  return niceCeil(Math.max(...all, 1))
})

const ticks = computed(() => chartTicks(max.value))
const grandTotal = computed(() =>
  props.series.reduce((s, ser) => s + ser.values.reduce((a, b) => a + b, 0), 0),
)

const seriesTotals = computed(() =>
  props.series.map((s) => ({
    ...s,
    total: s.values.reduce((a, b) => a + b, 0),
  })),
)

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

const autoInsight = computed(() =>
  hasData.value ? insightGroupedLead(props.series, props.unit) : '',
)

function pct(part: number) {
  if (!grandTotal.value) return 0
  return Math.round((part / grandTotal.value) * 100)
}

function showIdxTip(e: MouseEvent, idx: number) {
  const root = rootEl.value
  if (!root) return
  const rect = root.getBoundingClientRect()
  hoverIdx.value = idx
  const catTotal = props.series.reduce((s, ser) => s + (ser.values[idx] || 0), 0)
  tip.value = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
    title: axisLabels.value[idx] || props.categories[idx] || '',
    rows: props.series.map((s) => {
      const value = s.values[idx] || 0
      return {
        color: s.color,
        label: s.label,
        value: `${formatChartTick(value)}${props.unit ? ` ${props.unit}` : ''}`,
        pct: catTotal ? `${Math.round((value / catTotal) * 100)}%` : undefined,
      }
    }),
  }
}

function hideTip() {
  tip.value = null
  hoverIdx.value = null
}
</script>

<template>
  <ChartsChartFrame
    :title="title"
    :subtitle="subtitle || 'Trend by series'"
    :metric-id="metricId"
    :href="href"
    :total="hasData ? grandTotal : undefined"
    :total-label="hasData ? `Total${unit ? ` (${unit})` : ''}` : undefined"
    icon="trending"
    :empty="!hasData"
    empty-text="Multi-series trend will appear once dated postings accumulate."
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
        <div class="flex w-11 shrink-0 flex-col justify-between pb-6 text-right text-[10px] tabular-nums text-muted" style="height: 12rem">
          <span v-for="(t, i) in ticks" :key="i">{{ formatChartTick(t) }}</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="relative h-48" @mouseleave="hideTip">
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
              <template v-if="hoverIdx != null">
                <circle
                  v-for="s in series"
                  :key="`dot-${s.id}`"
                  :cx="categories.length <= 1 ? 50 : (hoverIdx / (categories.length - 1)) * 100"
                  :cy="92 - ((s.values[hoverIdx] || 0) / max) * 78"
                  r="2.4"
                  :fill="s.color"
                  vector-effect="non-scaling-stroke"
                />
              </template>
            </svg>
            <div class="absolute inset-0 flex">
              <button
                v-for="(cat, idx) in categories"
                :key="cat"
                type="button"
                class="h-full flex-1 cursor-crosshair bg-transparent"
                :aria-label="`Show values for ${axisLabels[idx]}`"
                @mousemove="showIdxTip($event, idx)"
              />
            </div>
          </div>
          <div class="mt-2 flex gap-1 border-t border-border pt-2">
            <span
              v-for="(label, i) in axisLabels"
              :key="categories[i]"
              class="min-w-0 flex-1 truncate text-center text-[11px] text-ink"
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
