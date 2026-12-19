<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const route = useRoute()
const { user, refresh, can } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { data, error, refresh: refreshData } = await useAsyncData(
  () => `crm-opportunity-${route.params.id}`,
  () => api(`/api/crm/opportunities/${route.params.id}`),
)

const dialogOpen = ref(false)
const productId = ref('p-red')
const qty = ref('')
const unitPrice = ref(48000)
const convertErrors = ref<string[]>([])
const createdOrderId = ref('')

const convertDisabled = computed(() => !data.value?.convert?.allowed)
const convertReasons = computed(() => data.value?.convert?.reasons || [])

async function onWon() {
  await refreshData()
}

function openConvert() {
  convertErrors.value = []
  dialogOpen.value = true
}

async function submitConvert() {
  convertErrors.value = []
  const cases = Number(qty.value)
  if (!productId.value || !(cases > 0)) {
    convertErrors.value = ['At least one product line is required', 'Quantity must be positive']
    return
  }
  try {
    const result = await api(`/api/crm/opportunities/${route.params.id}/convert-to-order`, {
      method: 'POST',
      body: {
        lines: [{ productId: productId.value, cases, unitPrice: Number(unitPrice.value) || 48000 }],
      },
    })
    createdOrderId.value = result.salesOrder?.id || ''
    dialogOpen.value = false
    await refreshData()
  } catch (err: unknown) {
    const payload = err as { data?: { errors?: string[]; data?: { errors?: string[] } }; statusMessage?: string; message?: string }
    convertErrors.value = payload.data?.errors || payload.data?.data?.errors || [
      payload.statusMessage || payload.message || 'Convert to order failed',
    ]
  }
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      :entity-label="String(route.params.id)"
      :title="data?.opportunity?.name || 'Opportunity'"
      subtitle="Win the opportunity first. Convert to order is a separate step and never happens automatically."
    >
      <template #actions>
        <DomainWorkflowActions
          machine="opportunity"
          :record-id="String(route.params.id)"
          @transitioned="onWon"
        />
        <UiButton
          data-testid="convert-to-order"
          :disabled="convertDisabled || !can('crm.write')"
          @click="openConvert"
        >
          Convert to order
        </UiButton>
      </template>
    </DomainPageHeader>

    <p v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</p>
    <UiCard v-else-if="data" class="space-y-3 p-4">
      <p class="text-sm text-muted">{{ data.opportunity.account }} · {{ data.opportunity.stage }} · {{ data.opportunity.status }}</p>
      <p class="text-sm">Sales orders in ERP: {{ data.salesOrderCount }}</p>
      <ul v-if="convertReasons.length" class="list-disc pl-5 text-sm text-status-danger-fg">
        <li v-for="reason in convertReasons" :key="reason">{{ reason }}</li>
      </ul>
      <p v-if="createdOrderId" class="text-sm">
        Created sales order
        <NuxtLink class="text-brand-gold hover:underline" to="/sell-and-settle/crm/orders">{{ createdOrderId }}</NuxtLink>
      </p>
      <DomainDataTable
        v-if="data.salesOrders?.length"
        :columns="[
          { key: 'id', label: 'Order' },
          { key: 'date', label: 'Date' },
          { key: 'status', label: 'Status' },
        ]"
        :rows="data.salesOrders"
      />
    </UiCard>

    <UiDialog v-model:open="dialogOpen" title="Convert to order" description="Account, product lines, and credit are validated before a sales order is created.">
      <form class="space-y-3" @submit.prevent="submitConvert">
        <UiFormField>
          <UiLabel for="convert-product">Product</UiLabel>
          <UiInput id="convert-product" data-testid="convert-product" v-model="productId" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="convert-qty">Quantity (cases)</UiLabel>
          <UiInput id="convert-qty" data-testid="convert-qty" v-model="qty" type="number" />
        </UiFormField>
        <ul v-if="convertErrors.length" data-testid="convert-errors" class="list-disc pl-5 text-sm text-status-danger-fg">
          <li v-for="item in convertErrors" :key="item">{{ item }}</li>
        </ul>
        <UiButton data-testid="convert-submit" type="submit">Create order</UiButton>
      </form>
    </UiDialog>
  </div>
</template>
