<script setup lang="ts">
import QRCode from 'qrcode'

const props = withDefaults(
  defineProps<{
    payload: string
    title?: string
    caption?: string
    showActions?: boolean
    size?: number
  }>(),
  {
    showActions: true,
    size: 148,
  },
)

const dataUrl = ref('')
const copied = ref(false)
const error = ref('')

watch(
  () => props.payload,
  async (value) => {
    error.value = ''
    if (!value) {
      dataUrl.value = ''
      return
    }
    try {
      dataUrl.value = await QRCode.toDataURL(value, {
        errorCorrectionLevel: 'M',
        margin: 1,
        width: props.size,
        color: { dark: '#111111', light: '#ffffff' },
      })
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'QR encode failed'
      dataUrl.value = ''
    }
  },
  { immediate: true },
)

async function copyPayload() {
  try {
    await navigator.clipboard.writeText(props.payload)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    copied.value = false
  }
}

function printLabel() {
  window.print()
}
</script>

<template>
  <div class="qr-label space-y-2 rounded-lg border border-border bg-surface p-3 print:border-0">
    <div>
      <p v-if="title" class="text-sm font-medium text-ink">{{ title }}</p>
      <p v-if="caption" class="text-xs text-muted">{{ caption }}</p>
    </div>
    <div class="flex justify-center bg-white p-2">
      <img v-if="dataUrl" :src="dataUrl" :alt="title || 'QR code'" :width="size" :height="size" />
      <p v-else-if="error" class="text-xs text-status-danger-fg">{{ error }}</p>
      <p v-else class="text-xs text-muted">No payload</p>
    </div>
    <p class="break-all font-mono text-[11px] text-muted">{{ payload }}</p>
    <div v-if="showActions" class="flex flex-wrap gap-2 print:hidden">
      <UiButton size="sm" variant="outline" @click="copyPayload()">{{ copied ? 'Copied' : 'Copy' }}</UiButton>
      <UiButton size="sm" variant="secondary" @click="printLabel()">Print</UiButton>
    </div>
  </div>
</template>
