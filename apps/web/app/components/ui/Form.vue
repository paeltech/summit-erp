<script setup lang="ts">
import { cn } from '../../../lib/utils'

defineProps<{ class?: string }>()
defineEmits<{ submit: [event: Event] }>()
</script>

<template>
  <form data-slot="form" :class="cn('space-y-4', $props.class)" @submit.prevent="$emit('submit', $event)">
    <slot />
  </form>
</template>
