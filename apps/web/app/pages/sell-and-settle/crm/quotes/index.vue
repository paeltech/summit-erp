<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const { queryParams } = useWorkspaceFilters('sell')
const data = await api('/api/crm', { query: queryParams.value })

const quotes = computed(() =>
  data.opportunities
    .filter((o) => ['Proposal', 'Negotiation'].includes(o.stage))
    .map((o) => ({
      id: `Q-${o.id}`,
      opportunity: o.name,
      account: o.account,
      amount: o.amount.toLocaleString(),
      date: o.date || o.expectedClose || '',
      status: o.stage === 'Proposal' ? 'Draft' : 'Sent',
    })),
)
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Quotes" subtitle="Proposal-stage opportunities presented as customer quotes." />
    <DomainDataTable
      :columns="[
        { key: 'id', label: 'Quote' },
        { key: 'date', label: 'Date' },
        { key: 'opportunity', label: 'Opportunity' },
        { key: 'account', label: 'Account' },
        { key: 'amount', label: 'Amount (TZS)' },
        { key: 'status', label: 'Status' },
      ]"
      :rows="quotes"
    >
      <template #cell-status="{ row }">
        <DomainStatusBadge :value="String(row.status)" />
      </template>
    </DomainDataTable>
  </div>
</template>