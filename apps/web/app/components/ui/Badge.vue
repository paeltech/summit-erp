<script setup lang="ts">
import { cn } from '../../../lib/utils'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    status?: 'success' | 'warning' | 'danger' | 'neutral' | 'review' | 'progress'
    class?: string
  }>(),
  { status: 'neutral' },
)

const classes = computed(() => {
  const map = {
    success: 'bg-status-success-bg text-status-success-fg',
    warning: 'bg-status-warning-bg text-status-warning-fg',
    danger: 'bg-status-danger-bg text-status-danger-fg',
    neutral: 'bg-status-neutral-bg text-status-neutral-fg',
    review: 'bg-status-review-bg text-status-review-fg',
    progress: 'bg-accent text-accent-foreground',
  } as const
  return map[props.status]
})
</script>

<template>
  <span
    :class="cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium', classes, props.class)"
  >
    <span class="size-1.5 rounded-full bg-current opacity-80" />
    <slot />
  </span>
</template>
