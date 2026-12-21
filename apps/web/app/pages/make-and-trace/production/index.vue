<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { can } = useSession()
const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('make')
const { data: config } = await useAsyncData('workspace-config-production', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'production-overview',
  () => api('/api/production', { query: queryParams.value }),
  { watch: [queryParams] },
)

const canCreate = computed(() => can('production.release') || can('admin.*'))
const createOpen = ref(false)
const saving = ref(false)
const saveError = ref('')
const form = reactive({
  productId: '',
  definitionId: '',
  description: '',
  targetQty: 1000,
})

const createableProducts = computed(() => data.value?.createableProducts || [])
const selectedProduct = computed(() => createableProducts.value.find((row) => row.id === form.productId))
const selectedDefinition = computed(() =>
  (data.value?.definitions || []).find((row) => row.id === form.definitionId),
)
const targetMeasure = computed(() => measureLabel(selectedProduct.value?.uom))
const plannedInputs = computed(() => {
  const definition = selectedDefinition.value
  if (!definition) return []
  return (definition.inputs || []).map((row) => ({
    product: row.product || row.productId,
    plannedQty: row.uom === 'ea' ? Math.round(row.qtyPerOutput * Number(form.targetQty || 0)) : Number((row.qtyPerOutput * Number(form.targetQty || 0)).toFixed(4)),
    uom: row.uom,
    measure: measureLabel(row.uom),
  }))
})

function productCaption(row: { name: string; sku?: string; brand?: string; vintage?: string; origin?: string }) {
  return [row.name, row.sku, row.brand, row.vintage, row.origin].filter(Boolean).join(' · ')
}

function openCreate() {
  saveError.value = ''
  const first = createableProducts.value[0]
  form.productId = first?.id || ''
  form.definitionId = first?.definitionId || ''
  form.description = first?.name || ''
  form.targetQty = 1000
  createOpen.value = true
}

watch(
  () => form.productId,
  (id) => {
    const product = createableProducts.value.find((row) => row.id === id)
    if (!product) return
    form.definitionId = product.definitionId || ''
    if (!form.description || createableProducts.value.some((row) => row.name === form.description)) {
      form.description = product.name
    }
  },
)

async function saveWorkOrder() {
  if (!canCreate.value) return
  saving.value = true
  saveError.value = ''
  try {
    await api('/api/production/work-orders', {
      method: 'POST',
      body: {
        productId: form.productId,
        definitionId: form.definitionId,
        targetQty: Number(form.targetQty),
        description: form.description,
      },
    })
    createOpen.value = false
    await refresh()
  } catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }; message?: string }
    saveError.value = err?.data?.statusMessage || err?.message || 'Could not create work order'
  } finally {
    saving.value = false
  }
}

async function onWorkOrderAction(row: Record<string, unknown>, action: string) {
  if (action === 'execute') await navigateTo('/make-and-trace/production/execute')
  if (action === 'open') await navigateTo(String(row.href))
  if (action === 'release') {
    await api('/api/workflows/transition', {
      method: 'POST',
      body: { machine: 'workOrder', id: String(row.id), action: 'release' },
    })
    await refresh()
  }
}

const decisions = computed(() => {
  const rows = (data.value?.workOrders || [])
    .filter((w) => !['Closed', 'Complete', 'Completed'].includes(String(w.status)))
    .slice(0, 8)
    .map((w) => ({
      id: w.id,
      title: w.id,
      detail: `${w.description || w.product} · ${w.targetLitres} ${w.measure || 'litres'} target`,
      status: String(w.status),
      href: String(w.href),
      actionLabel: w.status === 'Released' ? 'Execute' : 'Open WO',
    }))
  return rows
})

const statusMix = computed(() => {
  const counts: Record<string, number> = {}
  for (const w of data.value?.workOrders || []) {
    counts[w.status] = (counts[w.status] || 0) + 1
  }
  return Object.entries(counts).map(([label, value]) => ({ label, value }))
})

const workOrderRows = computed(() =>
  (data.value?.workOrders || []).map((row) => ({
    ...row,
    description: row.description || row.product,
    quantity: row.targetLitres,
    measure: row.measure || measureLabel(row.uom) || 'litres',
  })),
)
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Production"
      subtitle="Output trends and open work orders that need release or shop-floor execution."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="make"
          hide-globals
          :filters="filters"
          :categories="config?.productCategories"
          :qc-statuses="config?.qcStatuses"
          :show-search="false"
          @update:family="setFilter('family', $event)"
          @update:supplier-id="setFilter('supplierId', $event)"
          @update:qc-status="setFilter('qcStatus', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <UiButton v-if="canCreate" data-testid="wo-create" size="sm" @click="openCreate">New work order</UiButton>
        <NuxtLink to="/make-and-trace/production/definitions"><UiButton variant="outline" size="sm">Definitions</UiButton></NuxtLink>
        <NuxtLink to="/make-and-trace/production/execute"><UiButton size="sm">Shop-floor execute</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <UiDialog
      v-model:open="createOpen"
      title="New work order"
      description="Create a draft job from an approved finished good and work definition. Quantity uses the product measure."
    >
      <UiForm data-testid="wo-create-form" class="space-y-3" @submit="saveWorkOrder">
        <UiFormField>
          <UiLabel for="wo-product">Finished good</UiLabel>
          <select
            id="wo-product"
            data-testid="wo-product"
            v-model="form.productId"
            class="flex h-9 w-full rounded-md border border-input bg-surface px-3 text-sm"
          >
            <option v-for="product in createableProducts" :key="product.id" :value="product.id">
              {{ productCaption(product) }}
            </option>
          </select>
        </UiFormField>
        <p v-if="selectedProduct" class="text-xs text-muted">
          {{ selectedProduct.name }}
          <span v-if="selectedProduct.brand"> · {{ selectedProduct.brand }}</span>
          <span v-if="selectedProduct.vintage"> · {{ selectedProduct.vintage }}</span>
          <span v-if="selectedProduct.origin"> · {{ selectedProduct.origin }}</span>
          <span v-if="selectedProduct.sku"> · {{ selectedProduct.sku }}</span>
        </p>
        <UiFormField>
          <UiLabel for="wo-definition">Work definition</UiLabel>
          <select
            id="wo-definition"
            data-testid="wo-definition"
            v-model="form.definitionId"
            class="flex h-9 w-full rounded-md border border-input bg-surface px-3 text-sm"
          >
            <option
              v-for="definition in (data?.definitions || []).filter((row) => row.productId === form.productId && row.status === 'Approved')"
              :key="definition.id"
              :value="definition.id"
            >
              {{ definition.id }} · {{ definition.product }}
            </option>
          </select>
        </UiFormField>
        <UiFormField>
          <UiLabel for="wo-description">Description</UiLabel>
          <UiInput id="wo-description" data-testid="wo-description" v-model="form.description" />
        </UiFormField>
        <UiFormField>
          <UiLabel for="wo-target-qty">Quantity</UiLabel>
          <UiInput id="wo-target-qty" data-testid="wo-target-qty" v-model.number="form.targetQty" type="number" min="0.0001" step="any" />
          <p class="text-xs text-muted">Measure: {{ targetMeasure || '—' }}</p>
        </UiFormField>
        <div v-if="plannedInputs.length" class="rounded-md border border-border p-3">
          <p class="mb-2 text-xs font-medium">Planned inputs</p>
          <p v-for="row in plannedInputs" :key="row.product" class="text-xs text-muted">
            {{ row.product }} · {{ row.plannedQty }} {{ row.measure || row.uom }}
          </p>
        </div>
        <p v-if="saveError" class="text-xs text-status-danger-fg">{{ saveError }}</p>
        <div class="flex justify-end gap-2">
          <UiButton type="button" variant="ghost" size="sm" @click="createOpen = false">Cancel</UiButton>
          <UiButton data-testid="wo-create-save" type="submit" size="sm" :disabled="saving">
            {{ saving ? 'Saving…' : 'Create draft' }}
          </UiButton>
        </div>
      </UiForm>
    </UiDialog>

    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Could not load production. {{ error.message }}
      <UiButton class="ml-3" size="sm" variant="secondary" @click="refresh()">Retry</UiButton>
    </div>

    <template v-else-if="data">
      <div class="grid gap-4 md:grid-cols-4">
        <DomainKpiCard
          v-for="kpi in data.kpis"
          :key="kpi.label"
          :label="kpi.label"
          :value="kpi.value"
          :href="kpi.href"
        />
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <ChartsSummitGroupedBarChart
          title="Output by product over time"
          metric-id="production-output-mix"
          href="/make-and-trace/production"
          x-axis-label="Close date"
          y-axis-label="Output qty"
          mode="grouped"
          :range="filters.range"
          :categories="data.outputByProductOverTime?.categories || []"
          :series="data.outputByProductOverTime?.series || []"
        />
        <ChartsSummitBarChart
          title="Bottles by work order"
          metric-id="yield-rate"
          href="/make-and-trace/production"
          x-axis-label="Work order"
          y-axis-label="Bottles"
          :data="data.outputChart"
        />
        <ChartsSummitDonutChart
          title="Work order status mix"
          href="/make-and-trace/production"
          :data="statusMix"
        />
      </div>

      <DomainDecisionQueue
        title="Work orders to advance"
        subtitle="Release, execute, or close open production jobs."
        :items="decisions"
        empty-title="No open work orders"
        empty-description="Released and in-progress WOs will appear here."
      />

      <DomainRecordBrowse title="Browse work orders" href="/make-and-trace/production/definitions" link-label="Definitions">
        <DomainDataTable
          :columns="[
            { key: 'id', label: 'Work order' },
            { key: 'date', label: 'Date' },
            { key: 'description', label: 'Description' },
            { key: 'product', label: 'Primary product' },
            { key: 'quantity', label: 'Quantity' },
            { key: 'measure', label: 'Measure' },
            { key: 'status', label: 'Status' },
            { key: 'actions', label: 'Actions', sortable: false, searchable: false },
          ]"
          :rows="workOrderRows"
          :row-link="(row) => String(row.href)"
        >
          <template #cell-status="{ row }">
            <DomainStatusBadge :value="String(row.status)" />
          </template>
          <template #cell-actions="{ row }">
            <DomainRowActions
              :row-id="String(row.id)"
              :actions="[
                { id: 'release', label: 'Release', permission: 'production.release', hidden: String(row.status) !== 'Draft' },
                { id: 'execute', label: 'Execute', permission: 'production.execute', hidden: ['Closed', 'Complete', 'Completed', 'Draft'].includes(String(row.status)) },
                { id: 'open', label: 'Open work order' },
              ]"
              @select="onWorkOrderAction(row, $event)"
            />
          </template>
        </DomainDataTable>
      </DomainRecordBrowse>
    </template>
    <div v-else class="text-sm text-muted">Loading production…</div>
  </div>
</template>
