<script setup lang="ts">
import {
  BAR_GEOMETRY,
  BRAND_SERIES_COLOR,
  chartTicks,
  formatChartAxisLabel,
  formatChartTick,
  insightConcentration,
  insightTopCategory,
  niceCeil,
  resolveSingleSeriesBarColors,
  shouldShowBarValueLabels,
} from '../../../lib/chart-format'

const props = withDefaults(
  defineProps<{
    title?: string
    subtitle?: string
    data: { label: string; value: number; color?: string }[]
    href?: string
    metricId?: string
    unit?: string
    xAxisLabel?: string
    yAxisLabel?: string
    insight?: string
    range?: string
  }>(),
  {
    xAxisLabel: 'Category',
    yAxisLabel: 'Value',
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

const fills = computed(() => resolveSingleSeriesBarColors(props.data || []))

const points = computed(() =>
  (props.data || []).map((d, i) => ({
    ...d,
    color: fills.value[i] || BRAND_SERIES_COLOR,
    axisLabel: formatChartAxisLabel(d.label, {
      range: props.range,
      allLabels: (props.data || []).map((p) => p.label),
    }),
  })),
)

const hasData = computed(() => points.value.some((d) => d.value > 0))
const grandTotal = computed(() => points.value.reduce((s, d) => s + d.value, 0))
const domainMax = computed(() => niceCeil(Math.max(...points.value.map((d) => d.value), 1)))
const ticks = computed(() => chartTicks(domainMax.value))
const showValueLabels = computed(() => shouldShowBarValueLabels(points.value.length, 1))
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

function pct(part: number) {
  if (!grandTotal.value) return 0
  return Math.round((part / grandTotal.value) * 100)
}

function showTip(e: MouseEvent, item: (typeof points.value)[number]) {
  const root = rootEl.value
  if (!root) return
  const rect = root.getBoundingClientRect()
  tip.value = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
    title: item.axisLabel,
    rows: [
      {
        color: item.color,
        label: props.yAxisLabel || 'Value',
        value: `${formatChartTick(item.value)}${props.unit ? ` ${props.unit}` : ''}`,
        pct: `${pct(item.value)}%`,
      },
    ],
  }
}

function hideTip() {
  tip.value = null
}
</script>

<template>
  <ChartsChartFrame
    :title="title"
    :subtitle="subtitle || 'Category compare'"
    :metric-id="metricId"
    :href="href"
    :total="hasData ? grandTotal : undefined"
    :total-label="hasData ? `Total${unit ? ` (${unit})` : ''}` : undefined"
    icon="chart"
    :empty="!points.length || !hasData"
    empty-text="No values in this period — adjust filters or post source records."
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
            <div class="relative flex h-full items-end gap-2.5 px-1">
              <div
                v-for="item in points"
                :key="item.label"
                class="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                @mousemove="showTip($event, item)"
                @mouseleave="hideTip"
              >
                <span
                  v-if="showValueLabels"
                  class="text-[10px] font-semibold tabular-nums text-ink"
                >{{ formatChartTick(item.value) }}</span>
                <div
                  class="w-full rounded-t-md transition-[height,filter] duration-300"
                  :style="{
                    height: `${barHeight(item.value)}px`,
                    backgroundColor: item.color,
                    maxWidth: `${BAR_GEOMETRY.singleMaxWidthPx}px`,
                    minHeight: item.value > 0 ? '10px' : '0',
                  }"
                />
              </div>
            </div>
          </div>
          <div class="mt-2 flex gap-2.5 border-t border-border pt-2">
            <span
              v-for="item in points"
              :key="`x-${item.label}`"
              class="min-w-0 flex-1 truncate text-center text-[11px] font-medium leading-tight text-ink"
              :title="item.label"
            >
              {{ item.axisLabel }}
            </span>
          </div>
          <p class="mt-1 text-center text-[11px] font-medium text-muted">{{ xAxisLabel }}</p>
        </div>
      </div>

      <ul class="space-y-1.5">
        <li
          v-for="item in points.filter((p) => p.value > 0)"
          :key="`leg-${item.label}`"
          class="flex items-center gap-2 rounded-md border border-border bg-shell/70 px-2.5 py-1.5 text-xs"
        >
          <span class="h-4 w-1 shrink-0 rounded-full" :style="{ backgroundColor: item.color }" />
          <span class="min-w-0 flex-1 truncate font-medium text-ink">{{ item.axisLabel }}</span>
          <span class="font-semibold tabular-nums text-ink">{{ formatChartTick(item.value) }}</span>
          <span class="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-accent-foreground">
            {{ pct(item.value) }}%
          </span>
        </li>
      </ul>

      <p v-if="autoInsight" class="rounded-md border border-border bg-shell px-2.5 py-1.5 text-[11px] leading-snug text-ink">
        <span class="font-semibold text-brand-gold">Insight · </span>{{ autoInsight }}
      </p>
    </div>
  </ChartsChartFrame>
</template>
