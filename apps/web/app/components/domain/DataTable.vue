<script setup lang="ts" generic="T extends Record<string, unknown>">
import { filterRows, sortRows } from '../../../lib/table-query'
import { DATE_COLUMN_KEYS, formatDate } from '../../utils/dates'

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

function cellText(row: T, key: string) {
  const value = row[key]
  if (DATE_COLUMN_KEYS.has(key)) return formatDate(value == null ? '' : String(value))
  return value
}
</script>

<template>
  <div class="overflow-hidden rounded-lg border border-border bg-card shadow-[var(--shadow-shell)]">
    <div
      v-if="!hideSearch"
      class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-shell px-3 py-2"
    >
      <div class="relative w-full max-w-xs">
        <DomainIcon name="search" class="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
        <input
          v-model="query"
          type="search"
          :placeholder="searchPlaceholder"
          class="h-8 w-full rounded-md border border-border bg-surface py-1.5 pl-8 pr-2.5 text-[13px] text-ink placeholder:text-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
          aria-label="Filter table rows"
        >
      </div>
      <p class="text-[11px] tabular-nums text-muted">
        {{ displayed.length }}{{ displayed.length === rows.length ? '' : ` of ${rows.length}` }} row{{ displayed.length === 1 ? '' : 's' }}
      </p>
    </div>
    <div v-else class="flex justify-end border-b border-border bg-shell px-3 py-1.5">
      <p class="text-[11px] tabular-nums text-muted">
        {{ displayed.length }} row{{ displayed.length === 1 ? '' : 's' }}
      </p>
    </div>
    <table class="w-full text-left text-[13px]">
      <thead class="border-b border-border bg-shell">
        <tr>
          <th
            v-for="col in columns"
            :key="col.key"
            class="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-muted"
            :class="[col.class, col.key === 'actions' ? 'w-12 text-right' : '']"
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
          <td :colspan="columns.length" class="px-3 py-10 text-center text-muted">No records found</td>
        </tr>
        <tr
          v-for="(row, i) in displayed"
          :key="i"
          class="border-b border-border last:border-0 hover:bg-shell/80"
        >
          <td v-for="col in columns" :key="col.key" class="px-3 py-2.5 align-middle" :class="col.class">
            <NuxtLink v-if="rowLink && col.key === columns[0]?.key" :to="rowLink(row)" class="font-medium text-ink hover:underline">
              <slot :name="`cell-${col.key}`" :row="row">{{ cellText(row, col.key) }}</slot>
            </NuxtLink>
            <slot v-else :name="`cell-${col.key}`" :row="row">{{ cellText(row, col.key) }}</slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
