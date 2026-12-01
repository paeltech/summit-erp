<script setup lang="ts">
defineProps<{
  account: {
    id: string
    name: string
    type: string
    region: string
    terms: string
    creditLimit: number
    status: string
    tags: string[]
    owner?: string
  }
}>()
</script>

<template>
  <UiCard class="p-5">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p class="text-xs uppercase tracking-wide text-muted">{{ account.id }}</p>
        <h2 class="mt-1 text-xl font-medium text-ink">{{ account.name }}</h2>
        <p class="mt-1 text-sm text-muted">{{ account.type }} · {{ account.region }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <DomainStatusBadge :value="account.status" />
        <UiBadge v-for="tag in account.tags" :key="tag" status="neutral">{{ tag }}</UiBadge>
      </div>
    </div>
    <dl class="mt-4 grid gap-3 text-sm sm:grid-cols-3">
      <div>
        <dt class="text-muted">Terms</dt>
        <dd class="font-medium text-ink">{{ account.terms }}</dd>
      </div>
      <div>
        <dt class="text-muted">Credit limit</dt>
        <dd class="font-medium text-ink">{{ (account.creditLimit / 1_000_000).toFixed(1) }}M TZS</dd>
      </div>
      <div>
        <dt class="text-muted">Owner</dt>
        <dd class="font-medium text-ink">{{ account.owner || '—' }}</dd>
      </div>
    </dl>
  </UiCard>
</template>