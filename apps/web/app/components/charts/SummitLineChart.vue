<script setup lang="ts">
import {
  formatChartAxisLabel,
  formatChartTick,
  niceCeil,
} from '../../../lib/chart-format'

const props = withDefaults(
  defineProps<{
    title?: string
    data: { label: string; value: number }[]
    href?: string
    metricId?: string
    color?: string
    xAxisLabel?: string
    yAxisLabel?: string
    unit?: string
    range?: string
  }>(),
  {
    xAxisLabel: 'Period',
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

const stroke = computed(() => props.color || 'var(--color-chart-1)')
const points = computed(() => props.data || [])
const hasData = computed(() => points.value.some((d) => d.value > 0))
const axisLabels = computed(() =>
  points.value.map((p) =>
    formatChartAxisLabel(p.label, { range: props.range, allLabels: points.value.map((x) => x.label) }),
  ),
)

const scale = computed(() => {
  const max = Math.max(...points.value.map((d) => d.value), 1)
  const top = niceCeil(max)
  return { min: 0, top, ticks: [top, top / 2, 0] }
})

const geometry = computed(() => {
  if (!points.value.length) return { line: '', dots: [] as { x: number; y: number; label: string; value: number; axisLabel: string }[] }
  const { top } = scale.value
  const dots = points.value.map((d, i) => {
    const x = points.value.length === 1 ? 50 : (i / (points.value.length - 1)) * 100
    const y = 92 - (d.value / top) * 78
    return {
      x,
      y,
      label: d.label,
      axisLabel: axisLabels.value[i] || d.label,
      value: d.value,
    }
  })
  return {
    line: dots.map((d) => `${d.x},${d.y}`).join(' '),
    dots,
  }
})

function showTip(e: MouseEvent, dot: (typeof geometry.value.dots)[number]) {
  const root = rootEl.value
  if (!root) return
  const rect = root.getBoundingClientRect()
  tip.value = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
    title: dot.axisLabel,
    rows: [
      {
        color: stroke.value,
        label: props.yAxisLabel || 'Value',
        value: `${formatChartTick(dot.value)}${props.unit ? ` ${props.unit}` : ''}`,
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
    subtitle="Trend over time"
    :metric-id="metricId"
    :href="href"
    icon="trending"
    :empty="!points.length || !hasData"
    empty-text="Trend will appear once metric source postings accumulate."
  >
    <div ref="rootEl" class="relative space-y-2">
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
          <span v-for="(t, i) in scale.ticks" :key="i">{{ formatChartTick(t) }}</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="relative h-48">
            <div class="pointer-events-none absolute inset-0 flex flex-col justify-between">
              <div v-for="i in 3" :key="i" class="border-t border-border/70" :class="i === 3 ? '' : 'border-dashed'" />
            </div>
            <svg viewBox="0 0 100 100" class="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none">
              <polyline
                fill="none"
                :stroke="stroke"
                stroke-width="2.5"
                stroke-linejoin="round"
                stroke-linecap="round"
                :points="geometry.line"
                vector-effect="non-scaling-stroke"
              />
              <circle
                v-for="(dot, i) in geometry.dots"
                :key="i"
                :cx="dot.x"
                :cy="dot.y"
                r="2.2"
                :fill="stroke"
                vector-effect="non-scaling-stroke"
                class="cursor-default"
                @mousemove="showTip($event, dot)"
                @mouseleave="hideTip"
              />
            </svg>
          </div>
          <div class="mt-2 flex gap-1 border-t border-border pt-2">
            <span
              v-for="(label, i) in axisLabels"
              :key="points[i]?.label || i"
              class="min-w-0 flex-1 truncate text-center text-[11px] text-ink"
            >
              {{ label }}
            </span>
          </div>
          <p class="mt-1 text-center text-[11px] font-medium text-muted">{{ xAxisLabel }}</p>
        </div>
      </div>
    </div>
  </ChartsChartFrame>
</template>
