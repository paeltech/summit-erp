<script setup lang="ts">
defineProps<{
  title: string
  recordId: string
  lines?: { label: string; value: string }[]
}>()

function print() {
  window.print()
}
</script>

<template>
  <UiCard class="p-4 print:border-0 print:shadow-none">
    <div class="mb-4 flex items-start justify-between gap-3">
      <div>
        <p class="text-xs uppercase tracking-wide text-muted">Evidence pack</p>
        <h3 class="text-lg font-medium">{{ title }}</h3>
        <p class="text-sm text-muted">{{ recordId }}</p>
      </div>
      <UiButton variant="outline" size="sm" class="print:hidden" @click="print">Print / PDF</UiButton>
    </div>
    <dl v-if="lines?.length" class="grid gap-2 sm:grid-cols-2">
      <div v-for="line in lines" :key="line.label" class="rounded-md bg-secondary/50 px-3 py-2">
        <dt class="text-xs text-muted">{{ line.label }}</dt>
        <dd class="text-sm font-medium">{{ line.value }}</dd>
      </div>
    </dl>
    <slot />
  </UiCard>
</template>
