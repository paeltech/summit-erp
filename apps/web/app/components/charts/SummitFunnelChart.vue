<script setup lang="ts">
import {
  formatChartTick,
  funnelConversionPct,
  paletteColor,
  taperFunnelValues,
} from '../../../lib/chart-format'

const props = defineProps<{
  title?: string
  subtitle?: string
  data: { label: string; value: number; color?: string }[]
  href?: string
  metricId?: string
}>()

type TipState = {
  x: number
  y: number
  title: string
  rows: { color?: string; label: string; value: string; pct?: string }[]
} | null

const tip = ref<TipState>(null)
const rootEl = ref<HTMLElement | null>(null)

const stages = computed(() => {
  const raw = props.data || []
  const tapered = taperFunnelValues(raw.map((d) => d.value))
  const peak = Math.max(...tapered, 1)
  return raw.map((d, i) => {
    const value = tapered[i] ?? 0
    const prev = i === 0 ? value : (tapered[i - 1] ?? value)
    const topW = Math.max((prev / peak) * 100, 12)
    const botW = Math.max((value / peak) * 100, 10)
    const tx0 = (100 - topW) / 2
    const bx0 = (100 - botW) / 2
    return {
      label: d.label,
      value,
      color: d.color || paletteColor(i),
      conversion: funnelConversionPct(value, i === 0 ? undefined : tapered[i - 1]),
      points: `${tx0},0 ${tx0 + topW},0 ${bx0 + botW},100 ${bx0},100`,
    }
  })
})

const top = computed(() => stages.value[0]?.value || 0)
const max = computed(() => Math.max(...stages.value.map((d) => d.value), 1))

function showTip(e: MouseEvent, stage: (typeof stages.value)[number]) {
  const root = rootEl.value
  if (!root) return
  const rect = root.getBoundingClientRect()
  tip.value = {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
    title: stage.label,
    rows: [
      {
        color: stage.color,
        label: 'Count',
        value: formatChartTick(stage.value),
        pct: `${stage.conversion}% of prior`,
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
    :subtitle="subtitle || 'Stage conversion at a glance'"
    :metric-id="metricId"
    :href="href"
    :total="top > 0 ? top : undefined"
    :total-label="top > 0 ? 'Top-of-funnel' : undefined"
    icon="crm"
    :empty="!stages.length || max <= 0"
    empty-text="Funnel stages will fill as leads, opportunities, and orders post."
  >
    <div ref="rootEl" class="relative space-y-3">
      <ChartsChartTip
        :visible="!!tip"
        :x="tip?.x"
        :y="tip?.y"
        :title="tip?.title"
        :rows="tip?.rows"
      />

      <div class="grid grid-cols-[5.5rem_minmax(0,1fr)_4.5rem] items-center gap-x-2 gap-y-1.5">
        <template v-for="stage in stages" :key="stage.label">
          <span class="inline-flex items-center gap-1.5 truncate text-xs font-medium text-ink">
            <span class="size-2 shrink-0 rounded-sm" :style="{ backgroundColor: stage.color }" />
            {{ stage.label }}
          </span>
          <div
            class="relative h-9 cursor-default"
            @mousemove="showTip($event, stage)"
            @mouseleave="hideTip"
          >
            <svg viewBox="0 0 100 100" class="h-full w-full" preserveAspectRatio="none" aria-hidden="true">
              <polygon :points="stage.points" :fill="stage.color" />
            </svg>
          </div>
          <div class="flex items-center justify-end gap-1.5 text-xs">
            <span class="font-semibold tabular-nums text-ink">{{ stage.value }}</span>
            <span
              class="rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-accent-foreground"
            >
              {{ stage.conversion }}%
            </span>
          </div>
        </template>
      </div>

      <p class="text-[11px] text-muted">
        Conversion is vs the prior stage (≤100%). Width tapers with stage volume from top-of-funnel.
      </p>
    </div>
  </ChartsChartFrame>
</template>
