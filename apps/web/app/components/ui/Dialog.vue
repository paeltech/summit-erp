<script setup lang="ts">
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from 'reka-ui'
import { cn } from '../../../lib/utils'

const open = defineModel<boolean>('open', { default: false })

defineProps<{
  title?: string
  description?: string
  class?: string
}>()
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogTrigger as-child>
      <slot name="trigger" />
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 bg-ink/40" />
      <DialogContent
        data-slot="dialog"
        :class="
          cn(
            'fixed left-1/2 top-1/2 z-50 max-h-[calc(100vh-2rem)] w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-border bg-card p-5 shadow-[var(--shadow-shell)]',
            $props.class,
          )
        "
      >
        <DialogTitle v-if="title" class="text-base font-medium text-ink">{{ title }}</DialogTitle>
        <DialogDescription v-if="description" class="mt-1 text-sm text-muted">
          {{ description }}
        </DialogDescription>
        <div class="mt-4">
          <slot />
        </div>
        <DialogClose class="absolute right-3 top-3 text-sm text-muted hover:text-ink" aria-label="Close">
          ×
        </DialogClose>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
