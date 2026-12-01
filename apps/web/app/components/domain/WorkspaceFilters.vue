<script setup lang="ts">
import type {
  FilterScope,
  WorkspaceAccountType,
  WorkspaceDepartment,
  WorkspaceFamily,
  WorkspaceFilters,
  WorkspaceLens,
  WorkspacePriority,
  WorkspaceQcStatus,
  WorkspaceRange,
  WorkspaceRegion,
} from '~/composables/useWorkspaceFilters'

export type FilterOption = { id: string; label: string }

const props = defineProps<{
  scope: FilterScope
  filters: WorkspaceFilters
  facilities?: { id: string; name: string }[]
  suppliers?: { id: string; name: string }[]
  categories?: FilterOption[]
  regions?: FilterOption[]
  accountTypes?: FilterOption[]
  departments?: FilterOption[]
  priorities?: FilterOption[]
  qcStatuses?: FilterOption[]
  /** Hide period/facility when the shell TopBar already shows ERP-wide globals. */
  hideGlobals?: boolean
  /** Status options for entity-list sub-filter. */
  statusOptions?: FilterOption[]
  showSearch?: boolean
}>()

const emit = defineEmits<{
  'update:range': [value: WorkspaceRange]
  'update:facilityId': [value: string]
  'update:lens': [value: WorkspaceLens]
  'update:family': [value: WorkspaceFamily]
  'update:supplierId': [value: string]
  'update:qcStatus': [value: WorkspaceQcStatus]
  'update:region': [value: WorkspaceRegion]
  'update:accountType': [value: WorkspaceAccountType]
  'update:department': [value: WorkspaceDepartment]
  'update:priority': [value: WorkspacePriority]
  'update:q': [value: string]
  'update:status': [value: string]
  reset: []
}>()

const showGlobals = computed(() => !props.hideGlobals)
const showListFilters = computed(() => props.scope !== 'home' && props.showSearch !== false)

const selectClass =
  'summit-select h-8 min-w-[9rem] rounded-md border border-border bg-shell px-2.5 text-[13px] text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30'

const scopeTitle = computed(() => {
  switch (props.scope) {
    case 'home':
      return 'Period & facility are ERP-wide (also in the top bar). Journey lens shows only that journey’s KPIs and charts.'
    case 'make':
      return 'Sub-filters scope Make & Trace rows by category, supplier, and QC. Search/status narrow entity lists without changing ERP-wide period/facility.'
    case 'sell':
      return 'Sub-filters scope Sell & Settle by region and account type. Search/status apply to accounts, leads, and orders in this journey.'
    case 'run':
      return 'Sub-filters scope Run & Improve by department and priority. Search/status apply to people, assets, and work orders.'
  }
})

const categoryOptions = computed(
  () =>
    props.categories || [
      { id: 'wine', label: 'Wine' },
      { id: 'juice', label: 'Juice' },
      { id: 'csd', label: 'CSD' },
      { id: 'bottles', label: 'Bottles' },
      { id: 'closures', label: 'Closures' },
      { id: 'labels', label: 'Labels' },
      { id: 'cartons', label: 'Cartons' },
      { id: 'ingredients', label: 'Ingredients' },
      { id: 'chemicals', label: 'Chemicals' },
    ],
)
</script>

<template>
  <div class="flex flex-wrap items-center gap-2" :title="scopeTitle">
    <template v-if="showGlobals">
      <select
        :value="filters.range"
        :class="selectClass"
        aria-label="Period"
        @change="emit('update:range', ($event.target as HTMLSelectElement).value as WorkspaceRange)"
      >
        <option value="7d">Last 7 days</option>
        <option value="30d">Last 30 days</option>
        <option value="90d">Last 90 days</option>
        <option value="all">All time</option>
      </select>
      <select
        :value="filters.facilityId"
        :class="selectClass"
        aria-label="Facility"
        @change="emit('update:facilityId', ($event.target as HTMLSelectElement).value)"
      >
        <option
          v-for="f in facilities || [{ id: 'fac-moshi', name: 'Summit Moshi Bottling' }]"
          :key="f.id"
          :value="f.id"
        >
          {{ f.name }}
        </option>
      </select>
    </template>

    <select
      v-if="scope === 'home'"
      :value="filters.lens"
      :class="selectClass"
      aria-label="Journey lens"
      @change="emit('update:lens', ($event.target as HTMLSelectElement).value as WorkspaceLens)"
    >
      <option value="all">All journeys</option>
      <option value="make">Make &amp; Trace</option>
      <option value="sell">Sell &amp; Settle</option>
      <option value="run">Run &amp; Improve</option>
    </select>

    <template v-if="scope === 'make'">
      <select
        :value="filters.family"
        :class="selectClass"
        aria-label="Category"
        @change="emit('update:family', ($event.target as HTMLSelectElement).value)"
      >
        <option value="all">All categories</option>
        <option v-for="c in categoryOptions" :key="c.id" :value="c.id">{{ c.label }}</option>
      </select>
      <select
        :value="filters.supplierId"
        :class="selectClass"
        aria-label="Supplier"
        @change="emit('update:supplierId', ($event.target as HTMLSelectElement).value)"
      >
        <option value="all">All suppliers</option>
        <option v-for="s in suppliers || []" :key="s.id" :value="s.id">{{ s.name }}</option>
      </select>
      <select
        :value="filters.qcStatus"
        :class="selectClass"
        aria-label="QC status"
        @change="emit('update:qcStatus', ($event.target as HTMLSelectElement).value as WorkspaceQcStatus)"
      >
        <option value="all">All QC</option>
        <option
          v-for="q in qcStatuses || [{ id: 'QC Hold', label: 'QC Hold' }, { id: 'Released', label: 'Released' }]"
          :key="q.id"
          :value="q.id"
        >
          {{ q.label }}
        </option>
      </select>
    </template>

    <template v-if="scope === 'sell'">
      <select
        :value="filters.region"
        :class="selectClass"
        aria-label="Region"
        @change="emit('update:region', ($event.target as HTMLSelectElement).value as WorkspaceRegion)"
      >
        <option value="all">All regions</option>
        <option
          v-for="r in regions || [{ id: 'Northern', label: 'Northern' }, { id: 'Coastal', label: 'Coastal' }, { id: 'Islands', label: 'Islands' }, { id: 'Southern', label: 'Southern' }, { id: 'Lake', label: 'Lake' }]"
          :key="r.id"
          :value="r.id"
        >
          {{ r.label }}
        </option>
      </select>
      <select
        :value="filters.accountType"
        :class="selectClass"
        aria-label="Account type"
        @change="emit('update:accountType', ($event.target as HTMLSelectElement).value as WorkspaceAccountType)"
      >
        <option value="all">All types</option>
        <option
          v-for="t in accountTypes || [{ id: 'Distributor', label: 'Distributor' }, { id: 'Hospitality', label: 'Hospitality' }, { id: 'Retail', label: 'Retail' }, { id: 'On-premise', label: 'On-premise' }]"
          :key="t.id"
          :value="t.id"
        >
          {{ t.label }}
        </option>
      </select>
    </template>

    <template v-if="scope === 'run'">
      <select
        :value="filters.department"
        :class="selectClass"
        aria-label="Department"
        @change="emit('update:department', ($event.target as HTMLSelectElement).value as WorkspaceDepartment)"
      >
        <option value="all">All departments</option>
        <option v-for="d in departments || []" :key="d.id" :value="d.id">{{ d.label }}</option>
        <template v-if="!departments?.length">
          <option value="Warehouse">Warehouse</option>
          <option value="Production">Production</option>
          <option value="Quality">Quality</option>
          <option value="Maintenance">Maintenance</option>
          <option value="Logistics">Logistics</option>
          <option value="Sales">Sales</option>
          <option value="Finance">Finance</option>
        </template>
      </select>
      <select
        :value="filters.priority"
        :class="selectClass"
        aria-label="Priority"
        @change="emit('update:priority', ($event.target as HTMLSelectElement).value as WorkspacePriority)"
      >
        <option value="all">All priorities</option>
        <option
          v-for="p in priorities || [{ id: 'High', label: 'High' }, { id: 'Medium', label: 'Medium' }, { id: 'Low', label: 'Low' }]"
          :key="p.id"
          :value="p.id"
        >
          {{ p.label }}
        </option>
      </select>
    </template>

    <template v-if="showListFilters">
      <input
        :value="filters.q"
        type="search"
        placeholder="Name, SKU, id…"
        :class="selectClass + ' min-w-[11rem]'"
        aria-label="Search"
        @change="emit('update:q', ($event.target as HTMLInputElement).value)"
        @keyup.enter="emit('update:q', ($event.target as HTMLInputElement).value)"
      >
      <select
        :value="filters.status"
        :class="selectClass"
        aria-label="Status"
        @change="emit('update:status', ($event.target as HTMLSelectElement).value)"
      >
        <option value="all">All statuses</option>
        <option
          v-for="s in statusOptions || [{ id: 'Active', label: 'Active' }, { id: 'Open', label: 'Open' }, { id: 'Pending', label: 'Pending' }, { id: 'Completed', label: 'Completed' }]"
          :key="s.id"
          :value="s.id"
        >
          {{ s.label }}
        </option>
      </select>
    </template>

    <UiButton variant="ghost" size="sm" @click="emit('reset')">Reset</UiButton>
    <NuxtLink
      to="/admin/configuration"
      class="text-[11px] font-medium text-brand-gold hover:underline"
    >
      Configure
    </NuxtLink>
  </div>
</template>
