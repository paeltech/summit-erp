<script setup lang="ts">
const props = defineProps<{ value: string }>()

const statusMap: Record<string, 'success' | 'warning' | 'danger' | 'neutral' | 'review' | 'progress'> = {
  released: 'success',
  paid: 'success',
  delivered: 'success',
  approved: 'success',
  closed: 'success',
  completed: 'success',
  available: 'success',
  won: 'success',
  draft: 'neutral',
  scheduled: 'neutral',
  open: 'neutral',
  new: 'neutral',
  hold: 'warning',
  'qc hold': 'warning',
  'on hold': 'warning',
  variance: 'warning',
  overdue: 'warning',
  pending: 'progress',
  'in progress': 'progress',
  submitted: 'progress',
  reserved: 'progress',
  picked: 'progress',
  review: 'review',
  'needs review': 'review',
  qualified: 'review',
  rejected: 'danger',
  blocked: 'danger',
  failed: 'danger',
  cancelled: 'danger',
  lost: 'danger',
}

const key = computed(() => props.value.toLowerCase())
const mapped = computed(() => statusMap[key.value] || 'neutral')
</script>

<template>
  <UiBadge :status="mapped">{{ value }}</UiBadge>
</template>
