<script setup lang="ts">
type FieldDef = {
  key: string
  label: string
  type: 'text' | 'number' | 'select'
  required?: boolean
  options?: { value: string; label: string }[]
}

const props = defineProps<{
  resource: string
  label: string
  fields: FieldDef[]
  canWrite: boolean
  /** Optional seed values when opening create */
  defaults?: Record<string, string | number>
}>()

const emit = defineEmits<{ saved: [entity: Record<string, unknown>]; closed: [] }>()

const open = ref(false)
const saving = ref(false)
const error = ref('')
const editingId = ref('')
const form = reactive<Record<string, string | number>>({})

function seedForm(source?: Record<string, unknown>) {
  error.value = ''
  for (const f of props.fields) {
    const current = source?.[f.key]
    const seed = current ?? props.defaults?.[f.key]
    form[f.key] = (seed as string | number | undefined) ?? (f.type === 'number' ? 0 : f.options?.[0]?.value || '')
  }
}

function openCreate() {
  editingId.value = ''
  seedForm()
  open.value = true
}

function openEdit(row: Record<string, unknown>) {
  if (!props.canWrite) return
  editingId.value = String(row.id || '')
  seedForm(row)
  open.value = true
}

async function remove(row: Record<string, unknown>) {
  if (!props.canWrite || !row.id) return
  if (!window.confirm(`Delete this ${props.label.toLowerCase()}?`)) return
  await $fetch(`/api/entities/${props.resource}/${row.id}`, { method: 'DELETE' })
  emit('saved', row)
}

async function submit() {
  if (!props.canWrite) return
  saving.value = true
  error.value = ''
  try {
    const body: Record<string, unknown> = {}
    for (const f of props.fields) {
      const raw = form[f.key]
      if (f.type === 'number') {
        body[f.key] = raw === '' || raw == null ? undefined : Number(raw)
      } else {
        body[f.key] = raw
      }
    }
    const res = editingId.value
      ? await $fetch<{ entity: Record<string, unknown> }>(`/api/entities/${props.resource}/${editingId.value}`, {
          method: 'PUT',
          body,
        })
      : await $fetch<{ entity: Record<string, unknown> }>(`/api/entities/${props.resource}`, {
          method: 'POST',
          body,
        })
    open.value = false
    emit('saved', res.entity)
  } catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }; message?: string }
    error.value = err?.data?.statusMessage || err?.message || 'Save failed'
  } finally {
    saving.value = false
  }
}

defineExpose({ openCreate, openEdit, remove })
</script>

<template>
  <div>
    <UiButton v-if="canWrite" size="sm" @click="openCreate">New {{ label.toLowerCase() }}</UiButton>

    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-start justify-center bg-ink/35 pt-20"
      @click.self="open = false; emit('closed')"
    >
      <div class="w-full max-w-md rounded-xl border border-border bg-surface p-4 shadow-lg">
        <div class="mb-3 flex items-center justify-between">
          <h3 class="text-sm font-semibold text-ink">{{ editingId ? 'Edit' : 'New' }} {{ label.toLowerCase() }}</h3>
          <button class="text-xs text-muted hover:text-ink" type="button" @click="open = false">Close</button>
        </div>
        <form class="space-y-3" @submit.prevent="submit">
          <div v-for="field in fields" :key="field.key" class="space-y-1">
            <UiLabel :for="`crud-${field.key}`">{{ field.label }}</UiLabel>
            <select
              v-if="field.type === 'select'"
              :id="`crud-${field.key}`"
              v-model="form[field.key]"
              class="flex h-9 w-full rounded-md border border-input bg-surface px-3 text-sm"
            >
              <option v-for="opt in field.options || []" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
            </select>
            <UiInput
              v-else
              :id="`crud-${field.key}`"
              v-model="form[field.key]"
              :type="field.type === 'number' ? 'number' : 'text'"
              :required="field.required"
            />
          </div>
          <p v-if="error" class="text-xs text-status-danger-fg">{{ error }}</p>
          <div class="flex justify-end gap-2 pt-1">
            <UiButton type="button" variant="ghost" size="sm" @click="open = false">Cancel</UiButton>
            <UiButton type="submit" size="sm" :disabled="saving">{{ saving ? 'Saving…' : 'Save' }}</UiButton>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
