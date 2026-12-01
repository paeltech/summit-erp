<script setup lang="ts">
definePageMeta({ layout: 'auth' })
const route = useRoute()
const permission = computed(() => String(route.query.permission || 'this action'))
</script>

<template>
  <UiCard class="p-6 text-center">
    <UiBadge class="mb-3">403</UiBadge>
    <h1 class="text-xl font-medium">Access denied</h1>
    <p class="mt-2 text-sm text-muted">Your role cannot perform {{ permission }}. Switch user or ask an administrator for access.</p>
    <div class="mt-6 flex justify-center gap-3">
      <NuxtLink to="/"><UiButton variant="outline">Home</UiButton></NuxtLink>
      <NuxtLink to="/auth/sign-in"><UiButton>Sign in again</UiButton></NuxtLink>
    </div>
  </UiCard>
</template>