<template>
  <div class="min-h-screen bg-canvas p-4 md:p-8">
    <div class="mx-auto max-w-3xl space-y-6">
      <div class="flex items-center justify-between">
        <NuxtLink to="/" class="text-sm text-muted hover:text-ink">← Back to workspace</NuxtLink>
        <p class="text-sm font-medium">Shop-floor capture</p>
      </div>
      <slot />
    </div>
  </div>
</template>
