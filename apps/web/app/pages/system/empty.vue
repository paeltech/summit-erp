<script setup lang="ts">
definePageMeta({ layout: 'app' })
</script>

<template>
  <div class="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
    <h1 class="text-xl font-medium text-ink">No records yet</h1>
    <p class="max-w-md text-sm text-muted">This workspace is empty. Start from a journey module or post your first source record.</p>
    <NuxtLink to="/" class="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">Back to home</NuxtLink>
  </div>
</template>