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

const scopeHint = computed(() => {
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
  <div class="space-y-2 rounded-lg border border-border bg-surface px-3 py-2.5 shadow-[var(--shadow-shell)]">
    <div class="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end">
      <template v-if="showGlobals">
        <div class="space-y-1">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">Period</p>
          <select
            :value="filters.range"
            :class="selectClass"
            @change="emit('update:range', ($event.target as HTMLSelectElement).value as WorkspaceRange)"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="all">All time</option>
          </select>
        </div>
        <div class="space-y-1">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">Facility</p>
          <select
            :value="filters.facilityId"
            :class="selectClass"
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
        </div>
      </template>

      <div v-if="scope === 'home'" class="space-y-1">
        <p class="text-[11px] font-medium uppercase tracking-wide text-muted">Journey lens</p>
        <select
          :value="filters.lens"
          :class="selectClass"
          @change="emit('update:lens', ($event.target as HTMLSelectElement).value as WorkspaceLens)"
        >
          <option value="all">All journeys</option>
          <option value="make">Make &amp; Trace</option>
          <option value="sell">Sell &amp; Settle</option>
          <option value="run">Run &amp; Improve</option>
        </select>
      </div>

      <template v-if="scope === 'make'">
        <div class="space-y-1">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">Category</p>
          <select
            :value="filters.family"
            :class="selectClass"
            @change="emit('update:family', ($event.target as HTMLSelectElement).value)"
          >
            <option value="all">All categories</option>
            <option v-for="c in categoryOptions" :key="c.id" :value="c.id">{{ c.label }}</option>
          </select>
        </div>
        <div class="space-y-1">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">Supplier</p>
          <select
            :value="filters.supplierId"
            :class="selectClass"
            @change="emit('update:supplierId', ($event.target as HTMLSelectElement).value)"
          >
            <option value="all">All suppliers</option>
            <option v-for="s in suppliers || []" :key="s.id" :value="s.id">{{ s.name }}</option>
          </select>
        </div>
        <div class="space-y-1">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">QC status</p>
          <select
            :value="filters.qcStatus"
            :class="selectClass"
            @change="emit('update:qcStatus', ($event.target as HTMLSelectElement).value as WorkspaceQcStatus)"
          >
            <option value="all">All QC</option>
            <option v-for="q in qcStatuses || [{ id: 'QC Hold', label: 'QC Hold' }, { id: 'Released', label: 'Released' }]" :key="q.id" :value="q.id">
              {{ q.label }}
            </option>
          </select>
        </div>
      </template>

      <template v-if="scope === 'sell'">
        <div class="space-y-1">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">Region</p>
          <select
            :value="filters.region"
            :class="selectClass"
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
        </div>
        <div class="space-y-1">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">Account type</p>
          <select
            :value="filters.accountType"
            :class="selectClass"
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
        </div>
      </template>

      <template v-if="scope === 'run'">
        <div class="space-y-1">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">Department</p>
          <select
            :value="filters.department"
            :class="selectClass"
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
        </div>
        <div class="space-y-1">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">Priority</p>
          <select
            :value="filters.priority"
            :class="selectClass"
            @change="emit('update:priority', ($event.target as HTMLSelectElement).value as WorkspacePriority)"
          >
            <option value="all">All priorities</option>
            <option v-for="p in priorities || [{ id: 'High', label: 'High' }, { id: 'Medium', label: 'Medium' }, { id: 'Low', label: 'Low' }]" :key="p.id" :value="p.id">
              {{ p.label }}
            </option>
          </select>
        </div>
      </template>

      <template v-if="showListFilters">
        <div class="space-y-1">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">Search</p>
          <input
            :value="filters.q"
            type="search"
            placeholder="Name, SKU, id…"
            :class="selectClass + ' min-w-[11rem]'"
            @change="emit('update:q', ($event.target as HTMLInputElement).value)"
            @keyup.enter="emit('update:q', ($event.target as HTMLInputElement).value)"
          >
        </div>
        <div class="space-y-1">
          <p class="text-[11px] font-medium uppercase tracking-wide text-muted">Status</p>
          <select
            :value="filters.status"
            :class="selectClass"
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
        </div>
      </template>

      <UiButton variant="ghost" size="sm" class="sm:ml-auto" @click="emit('reset')">Reset filters</UiButton>
    </div>
    <p class="text-[11px] text-muted">
      {{ scopeHint }}
      <NuxtLink to="/admin/configuration" class="ml-1 font-medium text-brand-gold hover:underline">Configure in Admin</NuxtLink>
    </p>
  </div>
</template>
