<script setup lang="ts">
export type AssistAction = {
  id?: string
  title: string
  detail?: string
  href: string
  actionLabel?: string
  severity?: 'critical' | 'warning' | 'info'
}

const props = defineProps<{
  title?: string
  /** Legacy string bullets (fallback) */
  insights?: string[]
  /** Preferred: actionable situation rows with CTAs */
  actions?: AssistAction[]
}>()

const rows = computed(() => {
  if (props.actions?.length) return props.actions
  return (props.insights || []).map((title, i) => ({
    id: `insight-${i}`,
    title,
    href: '/',
    actionLabel: 'Open workspace',
    severity: 'info' as const,
  }))
})

function severityDot(severity?: string) {
  if (severity === 'critical') return 'bg-status-danger-fg'
  if (severity === 'warning') return 'bg-status-warning-fg'
  return 'bg-brand-gold'
}
</script>

<template>
  <section
    v-if="rows.length"
    class="overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--shadow-shell)]"
    aria-label="Ops assist"
  >
    <div class="flex items-center justify-between gap-3 border-b border-border bg-shell px-3.5 py-2.5">
      <div>
        <p class="inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight text-ink">
          <DomainIcon name="alert" class="size-3.5 text-brand-gold" />
          {{ title || 'Ops assist' }}
        </p>
        <p class="text-[11px] text-muted">Highest-severity exceptions — act from the source record.</p>
      </div>
      <span class="rounded-md bg-secondary px-2 py-0.5 text-[11px] tabular-nums text-muted">
        {{ rows.length }} open
      </span>
    </div>

    <ul class="divide-y divide-border">
      <li v-for="(row, i) in rows" :key="row.id || `${row.href}-${i}`">
        <div class="assist-row flex flex-wrap items-center gap-3 px-3.5 py-2.5 hover:bg-shell/80">
          <span
            class="mt-0.5 h-2 w-2 shrink-0 rounded-full"
            :class="severityDot(row.severity)"
            aria-hidden="true"
          />
          <div class="min-w-0 flex-1">
            <p class="text-sm font-medium leading-snug text-ink">{{ row.title }}</p>
            <p v-if="row.detail" class="text-[12px] leading-snug text-muted">{{ row.detail }}</p>
          </div>
          <NuxtLink
            :to="row.href"
            class="inline-flex h-8 shrink-0 items-center rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:bg-wine-noir-forte"
          >
            {{ row.actionLabel || 'Resolve' }}
          </NuxtLink>
        </div>
      </li>
    </ul>
  </section>
</template>
