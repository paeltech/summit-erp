<script setup lang="ts">
import type { SummitIconName } from '~/utils/icons'
import { formatChartTick } from '../../../lib/chart-format'

defineProps<{
  title?: string
  subtitle?: string
  metricId?: string
  href?: string
  /** Large first-look total */
  total?: number | string
  totalLabel?: string
  icon?: SummitIconName
  empty?: boolean
  emptyText?: string
}>()
</script>

<template>
  <UiCard class="flex flex-col overflow-hidden p-0">
    <div class="flex items-start justify-between gap-3 border-b border-border px-3.5 py-3">
      <div class="min-w-0 flex items-start gap-2.5">
        <span
          v-if="icon"
          class="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-shell text-brand-gold"
        >
          <DomainIcon :name="icon" class="size-4" />
        </span>
        <div class="min-w-0">
          <h3 v-if="title" class="text-sm font-semibold tracking-tight text-ink">{{ title }}</h3>
          <p v-if="subtitle || metricId" class="mt-0.5 text-[11px] text-muted">
            {{ subtitle || (metricId ? `Metric · ${metricId}` : '') }}
          </p>
          <div v-if="total != null && total !== ''" class="mt-1.5">
            <p class="text-[22px] font-semibold leading-none tracking-tight tabular-nums text-ink">
              {{ typeof total === 'number' ? formatChartTick(total) : total }}
            </p>
            <p v-if="totalLabel" class="mt-1 text-[11px] font-medium text-muted">{{ totalLabel }}</p>
          </div>
        </div>
      </div>
      <NuxtLink
        v-if="href"
        :to="href"
        class="shrink-0 text-[11px] font-semibold text-brand-gold hover:underline"
      >
        Source
      </NuxtLink>
    </div>

    <div v-if="empty" class="flex min-h-40 flex-1 flex-col items-center justify-center gap-2 px-4 py-8 text-center">
      <span class="inline-flex size-9 items-center justify-center rounded-md border border-dashed border-border bg-shell text-muted">
        <DomainIcon name="inbox" class="size-4" />
      </span>
      <p class="max-w-xs text-sm text-muted">{{ emptyText || 'No values in this period.' }}</p>
    </div>
    <div v-else class="flex-1 px-3.5 py-3">
      <slot />
    </div>
  </UiCard>
</template>
