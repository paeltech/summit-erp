<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const { queryParams } = useWorkspaceFilters('sell')
const data = await api('/api/finance', { query: queryParams.value })

const route = useRoute()
const requestedInvoice = typeof route.query.invoice === 'string' ? route.query.invoice : ''
const invoiceId = ref(
  data.invoices.some((i) => i.id === requestedInvoice) ? requestedInvoice : data.invoices.find((i) => i.balance > 0)?.id || '',
)
const amount = ref(0)
const reference = ref('')
const message = ref('')
const error = ref('')

watch(
  invoiceId,
  (id) => {
    const inv = data.invoices.find((i) => i.id === id)
    amount.value = inv?.balance || 0
  },
  { immediate: true },
)

async function postPayment() {
  error.value = ''
  message.value = ''
  try {
    await api('/api/finance/payments', {
      method: 'POST',
      body: {
        invoiceId: invoiceId.value,
        amount: amount.value,
        reference: reference.value || undefined,
        idempotencyKey: `pay-${invoiceId.value}-${amount.value}`,
      },
    })
    message.value = 'Payment posted to journal'
  } catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }; statusMessage?: string }
    error.value = err.data?.statusMessage || err.statusMessage || 'Payment failed'
  }
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Record payment" subtitle="Post cash application with idempotent journal event." />
    <UiCard class="max-w-lg space-y-4 p-5">
      <div class="space-y-2">
        <UiLabel>Invoice</UiLabel>
        <select v-model="invoiceId" class="h-9 w-full rounded-md border border-border px-3 text-sm">
          <option v-for="inv in data.invoices" :key="inv.id" :value="inv.id">
            {{ inv.id }} — balance {{ inv.balance.toLocaleString() }}
          </option>
        </select>
      </div>
      <div class="space-y-2">
        <UiLabel>Amount (TZS)</UiLabel>
        <UiInput v-model.number="amount" type="number" />
      </div>
      <div class="space-y-2">
        <UiLabel>Reference</UiLabel>
        <UiInput v-model="reference" placeholder="Bank ref" />
      </div>
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <p v-if="message" class="text-sm text-ink">{{ message }}</p>
      <UiButton variant="gold" :disabled="!invoiceId || amount <= 0" @click="postPayment">Post payment</UiButton>
    </UiCard>
  </div>
</template>