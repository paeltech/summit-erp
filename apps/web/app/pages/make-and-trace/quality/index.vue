<script setup lang="ts">
const api = useApiFetch()
definePageMeta({ layout: 'app' })
const { filters, queryParams, setFilter, resetFilters } = useWorkspaceFilters('make')
const { data: config } = await useAsyncData('workspace-config-quality', () => api('/api/config'))
const { data, pending, error, refresh } = await useAsyncData(
  'quality-overview',
  () => api('/api/quality', { query: queryParams.value }),
  { watch: [queryParams] },
)

const decisions = computed(() =>
  (data.value?.workbench || []).map((row) => ({
    id: row.id,
    title: `${row.lotId} · ${row.product}`,
    detail: `${row.physical} units · ${row.qcStatus}`,
    status: 'Pending disposition',
    href: String(row.href),
    actionLabel: 'Dispose',
  })),
)
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Quality workbench"
      subtitle="See hold mix first, then clear pending dispositions before release."
    >
      <template #actions>
        <DomainWorkspaceFilters
          scope="make"
          hide-globals
          :filters="filters"
          :categories="config?.productCategories"
          :qc-statuses="config?.qcStatuses"
          :status-options="[{ id: 'Pending', label: 'Pending' }, { id: 'Complete', label: 'Complete' }]"
          @update:family="setFilter('family', $event)"
          @update:supplier-id="setFilter('supplierId', $event)"
          @update:qc-status="setFilter('qcStatus', $event)"
          @update:q="setFilter('q', $event)"
          @update:status="setFilter('status', $event)"
          @reset="resetFilters()"
        />
        <UiButton variant="outline" size="sm" :disabled="pending" @click="refresh()">Refresh</UiButton>
        <NuxtLink to="/make-and-trace/quality/specs"><UiButton variant="outline" size="sm">Specs</UiButton></NuxtLink>
        <NuxtLink to="/make-and-trace/quality/capa"><UiButton variant="outline" size="sm">CAPA</UiButton></NuxtLink>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Could not load quality workbench. {{ error.message }}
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
          :delta="kpi.delta"
        />
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <ChartsSummitDonutChart
          title="Lot QC mix"
          metric-id="qc-hold-count"
          href="/make-and-trace/quality"
          :data="data.statusChart"
        />
        <ChartsSummitBarChart
          v-if="data.capa?.length"
          title="Open quality CAPAs by owner"
          metric-id="qc-hold-count"
          href="/make-and-trace/quality/capa"
          x-axis-label="Owner"
          y-axis-label="Open actions"
          :data="Object.entries(
            data.capa.reduce((acc: Record<string, number>, a) => {
              acc[a.owner] = (acc[a.owner] || 0) + 1
              return acc
            }, {}),
          ).map(([label, value]) => ({ label, value }))"
        />
      </div>

      <DomainDecisionQueue
        title="Dispositions to complete"
        subtitle="Pending inspections — release, hold, reject, or rework with scoped qty."
        :items="decisions"
        empty-title="No pending inspections"
        empty-description="Inbound and finished lots awaiting disposition will appear here."
      />

      <DomainRecordBrowse title="Browse inspections & CAPA" href="/make-and-trace/quality/capa">
        <DomainDataTable
          :columns="[
            { key: 'id', label: 'Inspection' },
            { key: 'date', label: 'Date' },
            { key: 'lotId', label: 'Lot' },
            { key: 'product', label: 'Product' },
            { key: 'status', label: 'Status' },
            { key: 'actions', label: 'Actions', sortable: false, searchable: false },
          ]"
          :rows="data.inspections || []"
          :row-link="(row) => String(row.href)"
        >
          <template #cell-status="{ row }">
            <DomainStatusBadge :value="String(row.status)" />
          </template>
          <template #cell-actions="{ row }">
            <DomainRowActions
              :row-id="String(row.id)"
              :actions="[
                { id: 'dispose', label: 'Dispose', permission: 'quality.disposition', hidden: !String(row.status).match(/pending|hold/i) },
                { id: 'open', label: 'Open inspection' },
              ]"
              @select="navigateTo(String(row.href))"
            />
          </template>
        </DomainDataTable>
      </DomainRecordBrowse>
    </template>
    <div v-else class="text-sm text-muted">Loading quality…</div>
  </div>
</template>
