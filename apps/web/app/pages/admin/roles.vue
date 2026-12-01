<script setup lang="ts">
type PermissionDef = {
  id: string
  label: string
  group: 'make' | 'sell' | 'run' | 'admin'
  description?: string
}

type RoleDefinition = {
  id: string
  label: string
  description: string
  permissions: string[]
  active: boolean
  system: boolean
}

definePageMeta({ layout: 'app' })
const { user, refresh } = useSession()
await refresh()
if (!user.value) await navigateTo('/auth/sign-in')

const { data, error, refresh: refreshRoles } = await useAsyncData('admin-roles', () =>
  $fetch<{ roles: RoleDefinition[]; catalog: PermissionDef[] }>('/api/admin/roles'),
)

const draft = ref<RoleDefinition[] | null>(null)
const selectedId = ref<string | null>(null)
const saving = ref(false)
const message = ref('')
const newLabel = ref('')

watch(
  data,
  (v) => {
    if (v) {
      draft.value = JSON.parse(JSON.stringify(v.roles)) as RoleDefinition[]
      if (!selectedId.value || !draft.value.some((r) => r.id === selectedId.value)) {
        selectedId.value = draft.value[0]?.id ?? null
      }
    }
  },
  { immediate: true },
)

const selected = computed(() => draft.value?.find((r) => r.id === selectedId.value) || null)

const groups: { id: PermissionDef['group']; title: string }[] = [
  { id: 'make', title: 'Make & Trace' },
  { id: 'sell', title: 'Sell & Settle' },
  { id: 'run', title: 'Run & Improve' },
  { id: 'admin', title: 'Admin' },
]

function slugify(label: string) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

function addRole() {
  if (!draft.value) return
  const label = newLabel.value.trim()
  if (!label) return
  const id = slugify(label)
  if (!id) {
    message.value = 'Enter a valid role name'
    return
  }
  if (draft.value.some((r) => r.id === id)) {
    message.value = `Role “${id}” already exists`
    return
  }
  draft.value.push({
    id,
    label,
    description: '',
    permissions: [],
    active: true,
    system: false,
  })
  selectedId.value = id
  newLabel.value = ''
  message.value = ''
}

function togglePermission(permId: string) {
  const role = selected.value
  if (!role) return
  if (role.permissions.includes(permId)) {
    role.permissions = role.permissions.filter((p) => p !== permId)
  } else {
    role.permissions = [...role.permissions, permId]
  }
}

async function save() {
  if (!draft.value) return
  saving.value = true
  message.value = ''
  try {
    const res = await $fetch<{ roles: RoleDefinition[] }>('/api/admin/roles', {
      method: 'PUT',
      body: { roles: draft.value },
    })
    draft.value = JSON.parse(JSON.stringify(res.roles)) as RoleDefinition[]
    message.value = 'Roles saved. API and route checks use the updated permission sets.'
    await refreshRoles()
  } catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }; message?: string }
    message.value = err?.data?.statusMessage || err?.message || 'Save failed'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <DomainPageHeader
      title="Roles"
      subtitle="Configure role permission bundles across Make, Sell, Run, and Admin. Seeded roles can be edited or disabled; custom roles can be added."
    >
      <template #actions>
        <UiButton :disabled="saving || !draft" @click="save()">{{ saving ? 'Saving…' : 'Save roles' }}</UiButton>
      </template>
    </DomainPageHeader>

    <div v-if="error" class="rounded-xl border border-destructive/30 bg-status-danger-bg p-4 text-sm text-status-danger-fg">
      Role management requires the admin role. {{ error.message }}
    </div>

    <p v-if="message" class="text-sm text-muted">{{ message }}</p>

    <template v-if="draft && data">
      <div class="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <UiCard class="space-y-3 p-3">
          <p class="px-1 text-[11px] uppercase tracking-wide text-muted">Roles</p>
          <button
            v-for="role in draft"
            :key="role.id"
            type="button"
            class="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition"
            :class="selectedId === role.id ? 'bg-accent text-accent-foreground' : 'text-ink/80 hover:bg-surface'"
            @click="selectedId = role.id"
          >
            <span class="truncate">{{ role.label }}</span>
            <span class="ml-2 text-[10px] uppercase tracking-wide opacity-70">
              {{ role.active ? (role.system ? 'seed' : 'custom') : 'off' }}
            </span>
          </button>
          <div class="space-y-2 border-t border-border pt-3">
            <UiInput v-model="newLabel" placeholder="New role name…" />
            <UiButton variant="secondary" size="sm" class="w-full" @click="addRole">Add role</UiButton>
          </div>
        </UiCard>

        <UiCard v-if="selected" class="space-y-4 p-4">
          <div class="grid gap-3 md:grid-cols-2">
            <div>
              <UiLabel class="mb-1">Label</UiLabel>
              <UiInput v-model="selected.label" />
            </div>
            <div>
              <UiLabel class="mb-1">Id</UiLabel>
              <UiInput :model-value="selected.id" disabled />
            </div>
          </div>
          <div>
            <UiLabel class="mb-1">Description</UiLabel>
            <UiTextarea v-model="selected.description" rows="2" />
          </div>
          <label class="flex items-center gap-2 text-sm">
            <input v-model="selected.active" type="checkbox" />
            Active (disabled roles cannot access any protected APIs or routes)
          </label>

          <div v-for="group in groups" :key="group.id" class="space-y-2">
            <p class="text-xs font-medium uppercase tracking-wide text-muted">{{ group.title }}</p>
            <div class="grid gap-2 sm:grid-cols-2">
              <label
                v-for="perm in data.catalog.filter((p) => p.group === group.id)"
                :key="perm.id"
                class="flex items-start gap-2 rounded-md border border-border px-3 py-2 text-sm"
              >
                <input
                  type="checkbox"
                  class="mt-0.5"
                  :checked="selected.permissions.includes(perm.id)"
                  @change="togglePermission(perm.id)"
                />
                <span>
                  <span class="font-medium">{{ perm.label }}</span>
                  <span class="mt-0.5 block text-xs text-muted">{{ perm.id }}{{ perm.description ? ` · ${perm.description}` : '' }}</span>
                </span>
              </label>
            </div>
          </div>
        </UiCard>
      </div>
    </template>
  </div>
</template>
