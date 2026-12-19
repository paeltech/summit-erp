<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const route = useRoute()
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const { queryParams } = useWorkspaceFilters('sell')
const data = await api('/api/finance', { query: queryParams.value })
const invoice = data.invoices.find((i) => i.id === route.params.id)
if (!invoice) {
  await navigateTo('/sell-and-settle/finance')
}
</script>

<template>
  <div v-if="invoice" class="space-y-6">
    <DomainPageHeader
      :title="invoice.id"
      :subtitle="`Invoice for ${invoice.account}`"
    >
      <template #actions>
        <NuxtLink :to="`/sell-and-settle/crm/accounts/${invoice.accountId}`" class="text-sm text-brand-gold hover:underline">View account</NuxtLink>
      </template>
    </DomainPageHeader>
    <DomainPrintEvidence
      :title="`Invoice ${invoice.id}`"
      :record-id="invoice.account"
      :lines="[
        { label: 'Sales order', value: invoice.salesOrderId },
        { label: 'Date', value: formatDate(invoice.date) },
        { label: 'Status', value: invoice.status },
        { label: 'Amount', value: `${invoice.amount.toLocaleString()} TZS` },
        { label: 'Balance', value: `${invoice.balance.toLocaleString()} TZS` },
      ]"
    />
    <UiCard class="grid gap-4 p-5 sm:grid-cols-2">
      <div>
        <p class="text-xs text-muted">Amount</p>
        <p class="text-lg font-medium">{{ invoice.amount.toLocaleString() }} TZS</p>
      </div>
      <div>
        <p class="text-xs text-muted">Balance</p>
        <p class="text-lg font-medium">{{ invoice.balance.toLocaleString() }} TZS</p>
      </div>
      <div>
        <p class="text-xs text-muted">Sales order</p>
        <p class="font-medium">{{ invoice.salesOrderId }}</p>
      </div>
      <div>
        <p class="text-xs text-muted">Status</p>
        <DomainStatusBadge :value="invoice.status" />
      </div>
    </UiCard>
  </div>
</template>