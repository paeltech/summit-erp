<script setup lang="ts">
import type { Crumb } from '~/utils/nav'
import { crumbsForPath } from '~/utils/nav'

const props = defineProps<{
  /** @deprecated Prefer crumbs or auto path — kept for gradual migration */
  breadcrumb?: string
  crumbs?: Crumb[]
  /** Optional entity/detail label appended to auto crumbs */
  entityLabel?: string
  title: string
  subtitle?: string
}>()

const route = useRoute()

const resolvedCrumbs = computed<Crumb[]>(() => {
  if (props.crumbs?.length) return props.crumbs
  if (props.breadcrumb) {
    return props.breadcrumb.split(/\s*\/\s*/).map((label) => ({ label }))
  }
  return crumbsForPath(route.path, props.entityLabel)
})
</script>

<template>
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div class="min-w-0 space-y-1">
      <DomainBreadcrumbs :items="resolvedCrumbs" />
      <h1 class="font-display text-[26px] font-bold leading-tight tracking-tight text-ink">
        {{ title }}
      </h1>
      <p v-if="subtitle" class="max-w-2xl text-[13px] leading-snug text-muted">{{ subtitle }}</p>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>
  </div>
</template>
