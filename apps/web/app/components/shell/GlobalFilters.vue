<script setup lang="ts">
import type { WorkspaceRange } from '~/composables/useWorkspaceFilters'
const api = useApiFetch()

const { filters, setFilter } = useWorkspaceFilters('home')
const { data: config } = await useAsyncData('global-filter-config', () => api('/api/config'), {
  lazy: true,
  server: false,
})

const selectClass =
  'summit-select h-8 min-w-[7.5rem] rounded-md border border-border bg-shell px-2 text-xs font-medium text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30'
</script>

<template>
  <div class="hidden items-center gap-2 lg:flex" title="ERP-wide period and facility">
    <label class="sr-only" for="global-range">Period</label>
    <select
      id="global-range"
      :value="filters.range"
      :class="selectClass"
      @change="setFilter('range', ($event.target as HTMLSelectElement).value as WorkspaceRange)"
    >
      <option value="7d">7 days</option>
      <option value="30d">30 days</option>
      <option value="90d">90 days</option>
      <option value="all">All time</option>
    </select>
    <label class="sr-only" for="global-facility">Facility</label>
    <select
      id="global-facility"
      :value="filters.facilityId"
      :class="selectClass"
      @change="setFilter('facilityId', ($event.target as HTMLSelectElement).value)"
    >
      <option
        v-for="f in config?.facilities || [{ id: 'fac-moshi', name: 'Summit Moshi' }]"
        :key="f.id"
        :value="f.id"
      >
        {{ f.name }}
      </option>
    </select>
  </div>
</template>
