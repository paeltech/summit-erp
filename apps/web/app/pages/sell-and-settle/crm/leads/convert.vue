<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')
const { queryParams } = useWorkspaceFilters('sell')
const data = await api('/api/crm', { query: queryParams.value })
const router = useRouter()

const route = useRoute()
const requestedLead = typeof route.query.lead === 'string' ? route.query.lead : ''
const leadId = ref(
  data.leads.some((l) => l.id === requestedLead && l.status !== 'Converted')
    ? requestedLead
    : data.leads.find((l) => l.status !== 'Converted')?.id || '',
)
const accountName = ref('')
const opportunityName = ref('')
const amount = ref(5_000_000)
const error = ref('')
const pending = ref(false)

async function submit() {
  error.value = ''
  pending.value = true
  try {
    const result = await api('/api/crm/leads/convert', {
      method: 'POST',
      body: {
        leadId: leadId.value,
        accountName: accountName.value || undefined,
        opportunityName: opportunityName.value || undefined,
        amount: amount.value,
      },
    })
    await router.push(`/sell-and-settle/crm/accounts/${result.account.id}`)
  } catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }; statusMessage?: string }
    error.value = err.data?.statusMessage || err.statusMessage || 'Conversion failed'
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader title="Convert lead" subtitle="Create account, contact, and opening opportunity in one posted flow." />
    <UiCard class="max-w-xl space-y-4 p-5">
      <div class="space-y-2">
        <UiLabel for="lead">Lead</UiLabel>
        <select id="lead" v-model="leadId" class="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm">
          <option v-for="lead in data.leads.filter((l) => l.status !== 'Converted')" :key="lead.id" :value="lead.id">
            {{ lead.name }} — {{ lead.company }}
          </option>
        </select>
      </div>
      <div class="space-y-2">
        <UiLabel for="account">Account name (optional)</UiLabel>
        <UiInput id="account" v-model="accountName" placeholder="Defaults to lead company" />
      </div>
      <div class="space-y-2">
        <UiLabel for="opp">Opportunity name (optional)</UiLabel>
        <UiInput id="opp" v-model="opportunityName" />
      </div>
      <div class="space-y-2">
        <UiLabel for="amount">Opportunity amount (TZS)</UiLabel>
        <UiInput id="amount" v-model.number="amount" type="number" />
      </div>
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <UiButton variant="gold" :disabled="pending || !leadId" @click="submit">
        {{ pending ? 'Converting…' : 'Convert lead' }}
      </UiButton>
    </UiCard>
  </div>
</template>