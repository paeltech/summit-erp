<script setup lang="ts">
import { paletteColor } from '../../../lib/chart-format'

const props = defineProps<{
  title?: string
  subtitle?: string
  data: { label: string; value: number }[]
  href?: string
  metricId?: string
}>()

const max = computed(() => Math.max(...props.data.map((d) => d.value), 1))
const total = computed(() => props.data.reduce((s, d) => s + d.value, 0))
const top = computed(() => props.data[0]?.value || 0)

function conversion(i: number) {
  if (i === 0) return 100
  const prev = props.data[i - 1]?.value || 0
  if (!prev) return 0
  return Math.round(((props.data[i]?.value || 0) / prev) * 100)
}
</script>

<template>
  <ChartsChartFrame
    :title="title"
    :subtitle="subtitle || 'Stage conversion at a glance'"
    :metric-id="metricId"
    :href="href"
    :total="total > 0 ? top : undefined"
    :total-label="total > 0 ? 'Top-of-funnel' : undefined"
    icon="crm"
    :empty="!data.length || max <= 0"
    empty-text="Funnel stages will fill as leads, opportunities, and orders post."
  >
    <div class="space-y-2">
      <div v-for="(item, i) in data" :key="item.label" class="space-y-1">
        <div class="flex items-center justify-between gap-2 text-xs">
          <span class="inline-flex items-center gap-1.5 font-medium text-ink">
            <span class="size-2 rounded-sm" :style="{ backgroundColor: paletteColor(i) }" />
            {{ item.label }}
          </span>
          <span class="flex items-center gap-2">
            <span class="font-semibold tabular-nums text-ink">{{ item.value }}</span>
            <span class="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-muted">
              {{ conversion(i) }}%
            </span>
          </span>
        </div>
        <div class="flex justify-center">
          <div
            class="h-7 rounded-md"
            :style="{
              width: `${Math.max((item.value / max) * 100, 14)}%`,
              backgroundColor: paletteColor(i),
            }"
          />
        </div>
      </div>
    </div>
  </ChartsChartFrame>
</template>
