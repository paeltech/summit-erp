<script setup lang="ts">
definePageMeta({ layout: 'app' })
const route = useRoute()
const key = computed(() => String(route.query.key || 'unknown'))
</script>

<template>
  <div class="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
    <UiBadge status="review">Posting state unknown</UiBadge>
    <h1 class="text-xl font-medium text-ink">Verify before retrying</h1>
    <p class="max-w-md text-sm text-muted">
      We could not confirm whether idempotency key <code class="rounded bg-secondary px-1">{{ key }}</code> completed. Check the audit journal before posting again.
    </p>
    <NuxtLink to="/admin/audit" class="text-sm text-brand-gold hover:underline">Open audit journal</NuxtLink>
  </div>
</template>