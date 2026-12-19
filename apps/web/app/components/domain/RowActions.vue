<script setup lang="ts">
export type RowActionItem = {
  id: string
  label: string
  permission?: string
  hidden?: boolean
  danger?: boolean
  testId?: string
}

const props = defineProps<{
  rowId: string
  actions: RowActionItem[]
}>()

const emit = defineEmits<{
  select: [id: string]
}>()

const { can } = useSession()
const open = ref(false)
const root = ref<HTMLElement | null>(null)

const visible = computed(() =>
  props.actions.filter((action) => !action.hidden && (!action.permission || can(action.permission))),
)

function toggle() {
  open.value = !open.value
}

function choose(id: string) {
  open.value = false
  emit('select', id)
}

function onDocumentClick(event: MouseEvent) {
  if (!open.value) return
  const target = event.target as Node | null
  if (root.value && target && !root.value.contains(target)) open.value = false
}

onMounted(() => document.addEventListener('click', onDocumentClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))
</script>

<template>
  <div v-if="visible.length" ref="root" class="relative flex justify-end" @click.stop>
    <button
      type="button"
      class="inline-flex size-8 items-center justify-center rounded-md text-muted hover:bg-secondary hover:text-ink"
      :aria-expanded="open"
      aria-haspopup="menu"
      :aria-label="`Actions for ${rowId}`"
      :data-testid="`row-actions-${rowId}`"
      @click="toggle"
    >
      <span aria-hidden="true" class="text-base leading-none">⋯</span>
    </button>
    <div
      v-if="open"
      role="menu"
      class="absolute right-0 z-20 mt-8 min-w-36 rounded-md border border-border bg-surface py-1 shadow-lg"
      :data-testid="`row-actions-menu-${rowId}`"
    >
      <button
        v-for="action in visible"
        :key="action.id"
        type="button"
        role="menuitem"
        class="block w-full px-3 py-1.5 text-left text-sm hover:bg-shell"
        :class="action.danger ? 'text-status-danger-fg' : 'text-ink'"
        :data-testid="action.testId || `row-action-${rowId}-${action.id}`"
        @click="choose(action.id)"
      >
        {{ action.label }}
      </button>
    </div>
  </div>
</template>
