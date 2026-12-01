<script setup lang="ts">
import { formatChartTick, insightHoldRate, paletteColor } from '../../../lib/chart-format'

const props = defineProps<{
  title?: string
  subtitle?: string
  data: { label: string; value: number; color?: string }[]
  href?: string
  metricId?: string
  insight?: string
  totalLabel?: string
}>()

type TipState = {
  x: number
  y: number
  title: string
  rows: { color?: string; label: string; value: string; pct?: string }[]
} | null

const tip = ref<TipState>(null)
const rootEl = ref<HTMLElement | null>(null)
const hoverLabel = ref<string | null>(null)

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
  const ranked = [...segments.value].sort((a, b) => b.value - a.value)
  const top = ranked[0]
  if (!top) return ''
  if (ranked.length >= 2) {
    const top2 = ranked.slice(0, 2).reduce((s, p) => s + p.value, 0)
    const share = Math.round((top2 / total.value) * 100)
    return `Top two buckets hold ${share}% of ${formatChartTick(rawTotal.value)} — treat the lead as the decision lever.`
  }
  return `${top.label} is ${Math.round(top.pct)}% of the mix (${top.value} of ${rawTotal.value}).`
})

function showTip(e: MouseEvent, seg: (typeof segments.value)[number]) {
  const root = rootEl.value
  if (!root) return
  const rect = root.getBoundingClientRect()
  hoverLabel.value = seg.label
  tip.value = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
    title: seg.label,
    rows: [
      {
        color: seg.color,
        label: props.totalLabel || 'Value',
        value: formatChartTick(seg.value),
        pct: `${Math.round(seg.pct)}%`,
      },
    ],
  }
}

function hideTip() {
  tip.value = null
  hoverLabel.value = null
}
</script>

<template>
  <ChartsChartFrame
    :title="title"
    :subtitle="subtitle || 'Status mix at a glance'"
    :metric-id="metricId"
    :href="href"
    :total="rawTotal > 0 ? rawTotal : undefined"
    :total-label="rawTotal > 0 ? (totalLabel || 'Total') : undefined"
    icon="chart"
    :empty="!data.length || rawTotal <= 0"
    empty-text="No mix yet — post source records to populate this breakdown."
  >
    <div ref="rootEl" class="relative space-y-3">
      <ChartsChartTip
        :visible="!!tip"
        :x="tip?.x"
        :y="tip?.y"
        :title="tip?.title"
        :rows="tip?.rows"
      />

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
              :stroke-width="hoverLabel === seg.label ? 6.2 : 5"
              stroke-linecap="butt"
              :stroke-dasharray="seg.dash"
              :stroke-dashoffset="seg.offset"
              class="cursor-default transition-[stroke-width] duration-150"
              @mousemove="showTip($event, seg)"
              @mouseleave="hideTip"
            />
          </svg>
          <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p class="text-lg font-semibold tabular-nums leading-none text-ink">{{ formatChartTick(rawTotal) }}</p>
            <p class="mt-1 text-[10px] font-medium uppercase tracking-wide text-muted">
              {{ totalLabel || 'total' }}
            </p>
          </div>
        </div>
        <ul class="min-w-0 flex-1 space-y-1.5">
          <li
            v-for="seg in segments"
            :key="seg.label"
            class="flex items-center gap-2 rounded-md border border-border bg-shell/60 px-2 py-1.5 text-sm transition-colors"
            :class="hoverLabel === seg.label ? 'border-brand-gold/50 bg-accent/70' : ''"
            @mousemove="showTip($event, seg)"
            @mouseleave="hideTip"
          >
            <span class="size-2.5 shrink-0 rounded-full" :style="{ backgroundColor: seg.color }" />
            <span class="min-w-0 flex-1 truncate font-medium text-ink">{{ seg.label }}</span>
            <span class="font-semibold tabular-nums text-ink">{{ formatChartTick(seg.value) }}</span>
            <span class="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-accent-foreground">
              {{ Math.round(seg.pct) }}%
            </span>
          </li>
        </ul>
      </div>
      <p v-if="autoInsight" class="rounded-md border border-border bg-shell px-2.5 py-1.5 text-[11px] leading-snug text-ink">
        <span class="font-semibold text-brand-gold">Insight · </span>{{ autoInsight }}
      </p>
    </div>
  </ChartsChartFrame>
</template>
