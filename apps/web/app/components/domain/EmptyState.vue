<script setup lang="ts">
defineProps<{
  title?: string
  description?: string
  actionLabel?: string
  actionTo?: string
}>()
</script>

<template>
  <div class="rounded-xl border border-dashed border-border bg-secondary/30 px-6 py-12 text-center">
    <p class="text-sm font-medium text-ink">{{ title || 'Nothing here yet' }}</p>
    <p class="mx-auto mt-2 max-w-md text-sm text-muted">
      {{ description || 'Records will appear once the related journey posts source documents.' }}
    </p>
    <NuxtLink v-if="actionTo" :to="actionTo" class="mt-4 inline-block">
      <UiButton variant="secondary" size="sm">{{ actionLabel || 'Go to workspace' }}</UiButton>
    </NuxtLink>
    <div v-if="$slots.default" class="mt-4">
      <slot />
    </div>
  </div>
</template>
