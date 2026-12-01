<script setup lang="ts">
export type DecisionItem = {
  id?: string
  title: string
  detail?: string
  status: string
  href: string
  actionLabel?: string
}

defineProps<{
  title?: string
  subtitle?: string
  items: DecisionItem[]
  emptyTitle?: string
  emptyDescription?: string
}>()
</script>

<template>
  <UiCard class="border-brand-gold/25 p-4">
    <div class="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h3 class="text-sm font-medium text-ink">{{ title || 'Decisions needed' }}</h3>
        <p v-if="subtitle" class="text-xs text-muted">{{ subtitle }}</p>
      </div>
      <p class="text-xs tabular-nums text-muted">{{ items.length }} open</p>
    </div>

    <div v-if="!items.length">
      <DomainEmptyState
        :title="emptyTitle || 'No open decisions'"
        :description="emptyDescription || 'Exceptions and approvals in this workspace will appear here.'"
      />
    </div>
    <ul v-else class="divide-y divide-border">
      <li v-for="(item, i) in items" :key="item.id || `${item.href}-${i}`" class="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium text-ink">{{ item.title }}</p>
          <p v-if="item.detail" class="text-xs text-muted">{{ item.detail }}</p>
        </div>
        <DomainStatusBadge :value="item.status" />
        <NuxtLink :to="item.href" class="text-xs font-medium text-brand-gold hover:underline">
          {{ item.actionLabel || 'Open' }} →
        </NuxtLink>
      </li>
    </ul>
  </UiCard>
</template>
