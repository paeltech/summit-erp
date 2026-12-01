<script setup lang="ts">
const props = defineProps<{
  machine: string
  recordId: string
}>()

const emit = defineEmits<{
  transitioned: [payload: { to: string; action: string }]
}>()

const pending = ref(false)
const error = ref('')
const actions = ref<{ action: string; label: string; to: string }[]>([])

async function load() {
  error.value = ''
  try {
    const res = await $fetch<{ actions: { action: string; label: string; to: string }[] }>(
      `/api/workflows/${props.machine}/${props.recordId}`,
    )
    actions.value = res.actions || []
  } catch (e) {
    const err = e as { data?: { statusMessage?: string }; message?: string }
    error.value = err?.data?.statusMessage || err?.message || 'Could not load actions'
    actions.value = []
  }
}

async function run(action: string) {
  pending.value = true
  error.value = ''
  try {
    const res = await $fetch<{ to: string; action: string; nextActions?: typeof actions.value }>(
      '/api/workflows/transition',
      {
        method: 'POST',
        body: {
          machine: props.machine,
          id: props.recordId,
          action,
          idempotencyKey: `${props.machine}:${props.recordId}:${action}:${Date.now()}`,
        },
      },
    )
    actions.value = res.nextActions || []
    emit('transitioned', { to: res.to, action: res.action })
  } catch (e) {
    const err = e as { data?: { statusMessage?: string }; message?: string }
    error.value = err?.data?.statusMessage || err?.message || 'Transition failed'
  } finally {
    pending.value = false
  }
}

watch(
  () => [props.machine, props.recordId],
  () => {
    void load()
  },
  { immediate: true },
)
</script>

<template>
  <div v-if="actions.length || error" class="flex flex-wrap items-center gap-2">
    <UiButton
      v-for="a in actions"
      :key="a.action"
      size="sm"
      variant="outline"
      :disabled="pending"
      @click="run(a.action)"
    >
      {{ a.label }}
    </UiButton>
    <p v-if="error" class="text-xs text-status-danger-fg">{{ error }}</p>
  </div>
</template>
