<script setup lang="ts">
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
  }>(),
  {
    xAxisLabel: 'Period',
    yAxisLabel: 'Value',
  },
)

const points = computed(() => props.data || [])
const hasData = computed(() => points.value.some((d) => d.value > 0))

const scale = computed(() => {
  const max = Math.max(...points.value.map((d) => d.value), 1)
  const min = 0
  const top = niceCeil(max)
  return { min, top, ticks: [top, top / 2, 0] }
})

const geometry = computed(() => {
  if (!points.value.length) return { line: '', dots: [] as { x: number; y: number; label: string; value: number }[] }
  const { top } = scale.value
  const dots = points.value.map((d, i) => {
    const x = points.value.length === 1 ? 50 : (i / (points.value.length - 1)) * 100
    const y = 92 - (d.value / top) * 78
    return { x, y, label: d.label, value: d.value }
  })
  return {
    line: dots.map((d) => `${d.x},${d.y}`).join(' '),
    dots,
  }
})

function niceCeil(n: number) {
  if (n <= 0) return 1
  const mag = 10 ** Math.floor(Math.log10(n))
  const norm = n / mag
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10
  return nice * mag
}

function formatValue(value: number) {
  if (Math.abs(value) >= 1000) return `${Math.round(value / 100) / 10}k`
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(1)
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
    <div v-if="!points.length || !hasData" class="flex h-56 items-center justify-center text-sm text-muted">
      Trend will appear once metric source postings accumulate.
    </div>
    <div v-else class="space-y-2">
      <p class="text-[11px] font-medium text-muted">{{ yAxisLabel }}{{ unit ? ` (${unit})` : '' }}</p>
      <div class="flex gap-2">
        <div class="flex w-11 shrink-0 flex-col justify-between pb-6 text-right text-[10px] tabular-nums text-muted" style="height: 12rem">
          <span v-for="(t, i) in scale.ticks" :key="i">{{ formatValue(t) }}</span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="relative h-48">
            <div class="pointer-events-none absolute inset-0 flex flex-col justify-between">
              <div v-for="i in 3" :key="i" class="border-t border-border/70" :class="i === 3 ? '' : 'border-dashed'" />
            </div>
            <svg viewBox="0 0 100 100" class="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none">
              <polyline
                fill="none"
                :stroke="color || 'var(--color-chart-1)'"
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
                r="1.8"
                :fill="color || 'var(--color-chart-1)'"
                vector-effect="non-scaling-stroke"
              >
                <title>{{ dot.label }}: {{ dot.value }}</title>
              </circle>
            </svg>
          </div>
          <div class="mt-2 flex gap-1 border-t border-border pt-2">
            <span
              v-for="p in points"
              :key="p.label"
              class="min-w-0 flex-1 truncate text-center text-[11px] text-muted"
            >
              {{ p.label }}
            </span>
          </div>
          <p class="mt-1 text-center text-[11px] font-medium text-muted">{{ xAxisLabel }}</p>
        </div>
      </div>
    </div>
  </UiCard>
</template>
