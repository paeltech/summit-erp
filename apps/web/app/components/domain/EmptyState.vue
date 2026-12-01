<script setup lang="ts">
defineProps<{
  title?: string
  description?: string
  actionLabel?: string
  actionTo?: string
}>()
</script>

<template>
  <div class="rounded-lg border border-dashed border-border bg-shell/80 px-6 py-10 text-center">
    <span class="mx-auto mb-3 inline-flex size-10 items-center justify-center rounded-md border border-border bg-surface text-muted">
      <DomainIcon name="inbox" class="size-5" />
    </span>
    <p class="text-sm font-semibold text-ink">{{ title || 'Nothing here yet' }}</p>
    <p class="mx-auto mt-1.5 max-w-md text-[13px] text-muted">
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
