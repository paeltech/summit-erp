<script setup lang="ts">
import { cn } from '../../../lib/utils'
defineProps<{ class?: string }>()
</script>

<template>
  <tr data-slot="table-row" :class="cn('border-b border-border transition-colors hover:bg-secondary/60', $props.class)">
    <slot />
  </tr>
</template>
