<script setup lang="ts">
const props = defineProps<{
  stages: string[]
  opportunities: {
    id: string
    name: string
    stage: string
    amount: number
    probability: number
    account?: string
    accountId?: string
  }[]
}>()

function byStage(stage: string) {
  return props.opportunities.filter((o) => o.stage === stage)
}

function formatAmount(amount: number) {
  return `${(amount / 1_000_000).toFixed(1)}M TZS`
}
</script>

<template>
  <div class="grid gap-3 lg:grid-cols-3 xl:grid-cols-5">
    <div v-for="stage in stages" :key="stage" class="min-h-48 rounded-xl border border-border bg-secondary/30 p-3">
      <div class="mb-2 flex items-center justify-between">
        <h4 class="text-sm font-medium text-ink">{{ stage }}</h4>
        <UiBadge status="neutral">{{ byStage(stage).length }}</UiBadge>
      </div>
      <div class="space-y-2">
        <NuxtLink
          v-for="opp in byStage(stage)"
          :key="opp.id"
          :to="opp.accountId ? `/sell-and-settle/crm/accounts/${opp.accountId}` : '/sell-and-settle/crm/pipeline'"
          class="block rounded-lg border border-border bg-card p-3 shadow-sm transition hover:border-brand-gold/40"
        >
          <p class="text-sm font-medium text-ink">{{ opp.name }}</p>
          <p class="text-xs text-muted">{{ opp.account || 'Unassigned account' }}</p>
          <p class="mt-2 text-xs font-medium text-brand-gold">{{ formatAmount(opp.amount) }} · {{ opp.probability }}%</p>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>