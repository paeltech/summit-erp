<script setup lang="ts">
defineProps<{
  activities: {
    id: string
    type: string
    subject: string
    dueAt?: string
    status: string
  }[]
}>()
</script>

<template>
  <div class="space-y-3">
    <div
      v-for="activity in activities"
      :key="activity.id"
      class="relative flex gap-3 rounded-lg border border-border bg-card p-3 pl-4"
    >
      <div class="absolute left-0 top-0 h-full w-1 rounded-l-lg bg-brand-gold/70" />
      <div class="flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs uppercase text-muted">{{ activity.type }}</span>
          <DomainStatusBadge :value="activity.status" />
        </div>
        <p class="mt-1 text-sm font-medium text-ink">{{ activity.subject }}</p>
        <p v-if="activity.dueAt" class="text-xs text-muted">Due {{ activity.dueAt }}</p>
      </div>
    </div>
    <p v-if="!activities.length" class="text-sm text-muted">No activities yet.</p>
  </div>
</template>