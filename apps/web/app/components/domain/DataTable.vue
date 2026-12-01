<script setup lang="ts" generic="T extends Record<string, unknown>">
import { filterRows, sortRows } from '../../../lib/table-query'

type Column = {
  key: string
  label: string
  class?: string
  /** When false, column header is not sortable. Default true. */
  sortable?: boolean
  /** When false, column values are excluded from search. Default true. */
  searchable?: boolean
}

const props = withDefaults(
  defineProps<{
    columns: Column[]
    rows: T[]
    rowLink?: (row: T) => string
    /** Hide the built-in search field (e.g. when the page already has a search filter). */
    hideSearch?: boolean
    searchPlaceholder?: string
  }>(),
  {
    hideSearch: false,
    searchPlaceholder: 'Filter rows…',
  },
)

const query = ref('')
const sortKey = ref<string | null>(null)
const sortDir = ref<'asc' | 'desc'>('asc')

function toggleSort(col: Column) {
  if (col.sortable === false) return
  if (sortKey.value === col.key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
    return
  }
  sortKey.value = col.key
  sortDir.value = 'asc'
}

const displayed = computed(() => {
  const searchableKeys = props.columns.filter((c) => c.searchable !== false).map((c) => c.key)
  const filtered = filterRows(props.rows, query.value, searchableKeys)
  return sortRows(filtered, sortKey.value, sortDir.value)
})

function sortIndicator(key: string) {
  if (sortKey.value !== key) return ''
  return sortDir.value === 'asc' ? ' ↑' : ' ↓'
}
</script>

<template>
  <div class="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
    <div
      v-if="!hideSearch"
      class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/30 px-3 py-2"
    >
      <input
        v-model="query"
        type="search"
        :placeholder="searchPlaceholder"
        class="h-8 w-full max-w-xs rounded-md border border-border bg-surface px-2.5 text-sm text-ink placeholder:text-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
        aria-label="Filter table rows"
      >
      <p class="text-xs text-muted">
        {{ displayed.length }}{{ displayed.length === rows.length ? '' : ` of ${rows.length}` }} row{{ displayed.length === 1 ? '' : 's' }}
      </p>
    </div>
    <div v-else class="flex justify-end border-b border-border bg-secondary/30 px-3 py-1.5">
      <p class="text-xs text-muted">
        {{ displayed.length }} row{{ displayed.length === 1 ? '' : 's' }}
      </p>
    </div>
    <table class="w-full text-left text-sm">
      <thead class="border-b border-border bg-secondary/50">
        <tr>
          <th
            v-for="col in columns"
            :key="col.key"
            class="px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted"
            :class="col.class"
          >
            <button
              v-if="col.sortable !== false"
              type="button"
              class="inline-flex items-center gap-0.5 hover:text-ink"
              @click="toggleSort(col)"
            >
              {{ col.label }}<span class="font-normal text-ink/70">{{ sortIndicator(col.key) }}</span>
            </button>
            <span v-else>{{ col.label }}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="!displayed.length">
          <td :colspan="columns.length" class="px-4 py-10 text-center text-muted">No records found</td>
        </tr>
        <tr
          v-for="(row, i) in displayed"
          :key="i"
          class="border-b border-border last:border-0 hover:bg-secondary/40"
        >
          <td v-for="col in columns" :key="col.key" class="px-4 py-3 align-middle" :class="col.class">
            <NuxtLink v-if="rowLink && col.key === columns[0]?.key" :to="rowLink(row)" class="font-medium text-ink hover:underline">
              <slot :name="`cell-${col.key}`" :row="row">{{ row[col.key] }}</slot>
            </NuxtLink>
            <slot v-else :name="`cell-${col.key}`" :row="row">{{ row[col.key] }}</slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
