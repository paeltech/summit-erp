<script setup lang="ts">
definePageMeta({ layout: 'app' })
</script>

<template>
  <div class="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
    <UiBadge status="warning">Offline draft</UiBadge>
    <h1 class="text-xl font-medium text-ink">Changes saved locally</h1>
    <p class="max-w-md text-sm text-muted">Your capture is queued until connectivity returns. Retry posting from the same idempotency key.</p>
    <NuxtLink to="/" class="text-sm text-brand-gold hover:underline">Back to workspace</NuxtLink>
  </div>
</template>