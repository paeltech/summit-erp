<script setup lang="ts">
definePageMeta({ layout: 'auth' })
const email = ref('')
const sent = ref(false)

function submit() {
  sent.value = true
}
</script>

<template>
  <UiCard class="p-6">
    <h1 class="text-xl font-medium">Reset password</h1>
    <p class="mt-1 text-sm text-muted">Summit staff accounts are managed by IT. Request a reset link for your work email.</p>
    <form v-if="!sent" class="mt-6 space-y-4" @submit.prevent="submit">
      <div class="space-y-2">
        <UiLabel for="email">Work email</UiLabel>
        <UiInput id="email" v-model="email" type="email" required />
      </div>
      <UiButton type="submit" class="w-full">Send reset link</UiButton>
    </form>
    <p v-else class="mt-6 text-sm text-ink">If an account exists for {{ email }}, instructions will be sent shortly.</p>
    <NuxtLink to="/auth/sign-in" class="mt-4 inline-block text-sm text-brand-gold hover:underline">← Back to sign in</NuxtLink>
  </UiCard>
</template>