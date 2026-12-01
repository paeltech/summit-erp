<script setup lang="ts">
const open = ref(false)
const query = ref('')
const router = useRouter()
const { count: alertCount } = useNotifications()

const links = [
  { label: 'Purchase orders', to: '/make-and-trace/procurement/purchase-orders' },
  { label: 'Receive delivery', to: '/make-and-trace/procurement/receive' },
  { label: 'Quality workbench', to: '/make-and-trace/quality' },
  { label: 'CRM pipeline', to: '/sell-and-settle/crm/pipeline' },
  { label: 'Customer 360', to: '/sell-and-settle/crm/accounts/ACC-001' },
  { label: 'Fulfillment', to: '/sell-and-settle/fulfillment' },
  { label: 'Analytics', to: '/run-and-improve/analytics' },
  { label: 'Audit explorer', to: '/admin/audit' },
]

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return links
  return links.filter((l) => l.label.toLowerCase().includes(q))
})

function go(to: string) {
  open.value = false
  query.value = ''
  router.push(to)
}

function onKey(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    open.value = !open.value
  }
  if (e.key === 'Escape') open.value = false
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <header class="flex h-14 items-center justify-between border-b border-border bg-surface px-6">
    <button
      class="flex w-full max-w-md items-center gap-2 rounded-md border border-border bg-canvas px-3 py-1.5 text-sm text-muted"
      @click="open = true"
    >
      <span>Search records, people, and lots</span>
      <span class="ml-auto text-xs">⌘K</span>
    </button>
    <div class="ml-4 flex items-center gap-4 text-sm text-muted">
      <ShellGlobalFilters />
      <span class="hidden sm:inline">{{ new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) }}</span>
      <NuxtLink to="/run-and-improve/analytics/actions" class="rounded-md bg-secondary px-2 py-1 text-xs text-ink">{{ alertCount }} alerts</NuxtLink>
    </div>

    <div v-if="open" class="fixed inset-0 z-50 flex items-start justify-center bg-ink/30 pt-24" @click.self="open = false">
      <div class="w-full max-w-lg rounded-xl border border-border bg-surface p-3 shadow-lg">
        <UiInput v-model="query" placeholder="Jump to a workspace…" class="mb-2" />
        <button
          v-for="item in filtered"
          :key="item.to"
          class="flex w-full rounded-md px-3 py-2 text-left text-sm hover:bg-secondary"
          @click="go(item.to)"
        >
          {{ item.label }}
        </button>
      </div>
    </div>
  </header>
</template>
