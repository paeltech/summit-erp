<script setup lang="ts">
import { cn } from '../../../lib/utils'
defineProps<{ class?: string }>()
</script>

<template>
  <td data-slot="table-cell" :class="cn('px-3 py-2 align-middle', $props.class)">
    <slot />
  </td>
</template>
