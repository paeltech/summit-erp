<script setup lang="ts">
import type { Crumb } from '~/utils/nav'

defineProps<{
  items: Crumb[]
}>()
</script>

<template>
  <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-1.5 text-xs uppercase tracking-wide text-muted">
    <template v-for="(item, i) in items" :key="`${item.label}-${i}`">
      <span v-if="i > 0" class="text-muted/50" aria-hidden="true">/</span>
      <NuxtLink
        v-if="item.to && i < items.length - 1"
        :to="item.to"
        class="hover:text-ink hover:underline"
      >
        {{ item.label }}
      </NuxtLink>
      <span v-else :class="i === items.length - 1 ? 'text-ink/70' : ''">{{ item.label }}</span>
    </template>
  </nav>
</template>
