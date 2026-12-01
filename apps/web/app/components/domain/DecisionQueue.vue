<script setup lang="ts">
export type DecisionItem = {
  id?: string
  title: string
  detail?: string
  status: string
  href: string
  actionLabel?: string
  severity?: 'critical' | 'warning' | 'info'
  impact?: string
  suggestedAction?: string
  area?: string
  owner?: string
}

defineProps<{
  title?: string
  subtitle?: string
  items: DecisionItem[]
  emptyTitle?: string
  emptyDescription?: string
}>()

function severityClass(severity?: string) {
  if (severity === 'critical') return 'bg-status-danger-bg text-status-danger-fg'
  if (severity === 'warning') return 'bg-status-warning-bg text-status-warning-fg'
  return 'bg-secondary text-muted'
}
</script>

<template>
  <section class="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--shadow-shell)]">
    <div class="flex flex-wrap items-end justify-between gap-2 border-b border-border bg-shell px-3.5 py-2.5">
      <div>
        <h3 class="font-display text-[13px] font-semibold tracking-tight text-ink">{{ title || 'Situations needing a decision' }}</h3>
        <p v-if="subtitle" class="text-[11px] text-muted">{{ subtitle }}</p>
      </div>
      <p class="text-[11px] tabular-nums text-muted">{{ items.length }} open</p>
    </div>

    <div v-if="!items.length" class="p-4">
      <DomainEmptyState
        :title="emptyTitle || 'No open situations'"
        :description="emptyDescription || 'Exceptions, approvals, and discrepancies in this workspace will appear here.'"
      />
    </div>
    <ul v-else class="divide-y divide-border">
      <li
        v-for="(item, i) in items"
        :key="item.id || `${item.href}-${i}`"
        class="grid gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start"
      >
        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide"
              :class="severityClass(item.severity)"
            >
              {{ item.severity || 'info' }}
            </span>
            <span v-if="item.area" class="text-[11px] text-muted">{{ item.area }}</span>
            <DomainStatusBadge :value="item.status" />
          </div>
          <p class="text-sm font-medium text-ink">{{ item.title }}</p>
          <p v-if="item.detail" class="text-xs leading-snug text-muted">{{ item.detail }}</p>
          <p v-if="item.impact" class="text-xs text-ink/80">
            <span class="font-medium text-muted">Impact · </span>{{ item.impact }}
          </p>
          <p v-if="item.suggestedAction" class="text-xs text-ink/80">
            <span class="font-medium text-muted">Next · </span>{{ item.suggestedAction }}
          </p>
        </div>
        <div class="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
          <p v-if="item.owner" class="text-[11px] text-muted">Owner · {{ item.owner }}</p>
          <NuxtLink
            :to="item.href"
            class="inline-flex items-center justify-center rounded-md border border-border bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:border-brand-gold/50 hover:text-brand-gold"
          >
            {{ item.actionLabel || 'Open' }} →
          </NuxtLink>
        </div>
      </li>
    </ul>
  </section>
</template>
