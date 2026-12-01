<script setup lang="ts">
import { paletteColor } from '../../../lib/chart-format'

const props = defineProps<{
  title?: string
  data: { label: string; value: number }[]
  href?: string
  metricId?: string
}>()

const max = computed(() => Math.max(...props.data.map((d) => d.value), 1))
</script>

<template>
  <UiCard class="p-3">
    <div class="mb-4 flex items-center justify-between gap-2">
      <div>
        <h3 v-if="title" class="font-display text-[13px] font-semibold tracking-tight text-ink">{{ title }}</h3>
        <p v-if="metricId" class="text-xs text-muted">Metric · {{ metricId }}</p>
      </div>
      <NuxtLink v-if="href" :to="href" class="text-xs text-brand-gold hover:underline">View source</NuxtLink>
    </div>
    <div v-if="!data.length || max <= 0" class="flex h-40 items-center justify-center text-sm text-muted">
      Funnel stages will fill as leads, opportunities, and orders post.
    </div>
    <div v-else class="space-y-2">
      <div v-for="(item, i) in data" :key="item.label" class="space-y-1">
        <div class="flex justify-between text-xs">
          <span class="font-medium text-ink">{{ item.label }}</span>
          <span class="font-semibold tabular-nums text-ink">{{ item.value }}</span>
        </div>
        <div class="flex justify-center">
          <div
            class="h-8 rounded-md shadow-sm"
            :style="{
              width: `${Math.max((item.value / max) * 100, 12)}%`,
              backgroundColor: paletteColor(i),
            }"
          />
        </div>
      </div>
    </div>
  </UiCard>
</template>
