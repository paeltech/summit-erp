<script setup lang="ts">
import { encodeCode128B, encodeEanOrUpc } from '../../../lib/code128'

const props = withDefaults(
  defineProps<{
    value: string
    symbology?: 'CODE128' | 'EAN13' | 'UPCA'
    caption?: string
    showActions?: boolean
  }>(),
  {
    symbology: 'CODE128',
    showActions: true,
  },
)

const copied = ref(false)

const pattern = computed(() => {
  if (!props.value) return ''
  if (props.symbology === 'EAN13' || props.symbology === 'UPCA') {
    return encodeEanOrUpc(props.value)
  }
  return encodeCode128B(props.value)
})

const bars = computed(() => {
  const p = pattern.value
  const modules: { dark: boolean; width: number }[] = []
  let i = 0
  while (i < p.length) {
    const dark = p[i] === '1'
    let width = 0
    while (i < p.length && (p[i] === '1') === dark) {
      width++
      i++
    }
    modules.push({ dark, width })
  }
  return modules
})

async function copyValue() {
  try {
    await navigator.clipboard.writeText(props.value)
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
  <div class="barcode-label space-y-2 rounded-lg border border-border bg-surface p-3 print:border-0">
    <p v-if="caption" class="text-xs text-muted">{{ caption }}</p>
    <div class="flex h-14 items-end overflow-hidden bg-white px-1 py-1">
      <span
        v-for="(mod, idx) in bars"
        :key="idx"
        class="inline-block h-full"
        :style="{
          width: `${mod.width * 1.6}px`,
          backgroundColor: mod.dark ? '#111' : 'transparent',
        }"
      />
    </div>
    <p class="font-mono text-xs tracking-wide text-ink">{{ value }}</p>
    <p class="text-[10px] uppercase tracking-wider text-muted">{{ symbology }}</p>
    <div v-if="showActions" class="flex flex-wrap gap-2 print:hidden">
      <UiButton size="sm" variant="outline" @click="copyValue()">{{ copied ? 'Copied' : 'Copy' }}</UiButton>
      <UiButton size="sm" variant="secondary" @click="printLabel()">Print</UiButton>
    </div>
  </div>
</template>
