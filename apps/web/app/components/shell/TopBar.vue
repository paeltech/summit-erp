<script setup lang="ts">
import { buildCommandIndex, filterCommandEntries, type CommandEntry } from '~/utils/command-index'

const open = ref(false)
const query = ref('')
const active = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)
const router = useRouter()
const { count: alertCount } = useNotifications()
const { user } = useSession()
const showCloseDay = computed(() => Boolean(user.value) && user.value?.role !== 'cms_editor')

const catalog = buildCommandIndex()
const filtered = computed(() => filterCommandEntries(catalog, query.value))

watch(filtered, () => {
  active.value = 0
})

function go(entry: CommandEntry) {
  open.value = false
  query.value = ''
  router.push(entry.path)
}

function onKey(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    open.value = !open.value
    if (open.value) nextTick(() => inputEl.value?.focus())
    return
  }
  if (!open.value) return
  if (e.key === 'Escape') {
    open.value = false
    return
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    active.value = Math.min(active.value + 1, Math.max(filtered.value.length - 1, 0))
  }
  if (e.key === 'ArrowUp') {
    e.preventDefault()
    active.value = Math.max(active.value - 1, 0)
  }
  if (e.key === 'Enter') {
    const hit = filtered.value[active.value]
    if (hit) go(hit)
  }
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

watch(open, (v) => {
  if (v) nextTick(() => inputEl.value?.focus())
})
</script>

<template>
  <header class="flex h-12 items-center justify-between gap-3 border-b border-border bg-surface px-3 md:px-4">
    <button
      type="button"
      class="flex h-8 w-full max-w-md items-center gap-2 rounded-md border border-border bg-shell px-2.5 text-left text-[13px] text-muted transition hover:border-brand-gold/40 hover:text-ink"
      @click="open = true"
    >
      <span class="truncate">Jump to pages, actions, workspaces…</span>
      <kbd class="ml-auto rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted">⌘K</kbd>
    </button>
    <div class="flex shrink-0 items-center gap-2.5 text-[13px] text-muted">
      <ShellGlobalFilters />
      <span class="hidden tabular-nums lg:inline">{{ new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) }}</span>
      <NuxtLink v-if="showCloseDay" to="/day-close">
        <UiButton data-testid="header-close-day" size="sm">Close day</UiButton>
      </NuxtLink>
      <NuxtLink
        to="/run-and-improve/analytics/actions"
        class="inline-flex h-8 items-center rounded-md border border-border bg-shell px-2.5 text-xs font-semibold text-ink transition hover:border-brand-gold/40"
      >
        {{ alertCount }} alerts
      </NuxtLink>
    </div>

    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-start justify-center bg-ink/40 pt-[11vh] backdrop-blur-[2px]"
      @click.self="open = false"
    >
      <div
        class="w-full max-w-xl overflow-hidden rounded-lg border border-border bg-surface shadow-xl shell-enter"
        role="dialog"
        aria-label="Command palette"
      >
        <div class="border-b border-border p-2.5">
          <input
            ref="inputEl"
            v-model="query"
            type="search"
            placeholder="Search pages and suggested actions…"
            class="h-10 w-full rounded-md border border-border bg-shell px-3 text-sm text-ink outline-none ring-brand-gold/25 focus:ring-2"
            autocomplete="off"
          />
        </div>
        <ul class="max-h-[50vh] overflow-auto p-1.5">
          <li v-if="!filtered.length" class="px-3 py-6 text-center text-sm text-muted">No matches</li>
          <li v-for="(item, i) in filtered" :key="item.id">
            <button
              type="button"
              class="flex w-full items-start gap-3 rounded-md px-2.5 py-2 text-left text-sm transition-colors"
              :class="i === active ? 'bg-secondary text-ink' : 'hover:bg-shell'"
              @mouseenter="active = i"
              @click="go(item)"
            >
              <span
                class="mt-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                :class="item.kind === 'action' ? 'bg-accent text-accent-foreground' : 'bg-secondary text-muted'"
              >
                {{ item.kind === 'action' ? 'Action' : 'Page' }}
              </span>
              <span class="min-w-0 flex-1">
                <span class="block font-semibold text-ink">{{ item.label }}</span>
                <span class="block truncate text-[11px] text-muted">{{ item.group }} · {{ item.path }}</span>
              </span>
            </button>
          </li>
        </ul>
        <p class="border-t border-border px-3 py-2 text-[11px] text-muted">
          ↑↓ navigate · Enter open · Esc close
        </p>
      </div>
    </div>
  </header>
</template>
