<script setup lang="ts">
definePageMeta({ layout: 'auth' })

const email = ref('admin@summit.local')
const password = ref('summit123')
const error = ref('')
const { login, demoMode } = useSession()

const demoUsers = [
  { email: 'admin@summit.local', role: 'Admin' },
  { email: 'receiving@summit.local', role: 'Receiving' },
  { email: 'quality@summit.local', role: 'Quality' },
  { email: 'production@summit.local', role: 'Production' },
  { email: 'sales@summit.local', role: 'Sales' },
  { email: 'finance@summit.local', role: 'Finance' },
  { email: 'warehouse@summit.local', role: 'Warehouse' },
  { email: 'dispatch@summit.local', role: 'Dispatch' },
]

function pickUser(next: string) {
  email.value = next
  password.value = 'summit123'
}

async function submit() {
  error.value = ''
  try {
    await login(email.value, password.value)
    await navigateTo('/')
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Sign-in failed'
  }
}
</script>

<template>
  <UiCard class="p-6">
    <h1 class="text-xl font-medium">Sign in</h1>
    <p class="mt-1 text-sm text-muted">
      {{ demoMode ? 'Demo cookie auth against seeded fixtures.' : 'Better Auth against Layerbase Postgres.' }}
    </p>
    <form class="mt-6 space-y-4" @submit.prevent="submit">
      <div class="space-y-2">
        <UiLabel for="email">Email</UiLabel>
        <UiInput id="email" v-model="email" type="email" required />
      </div>
      <div class="space-y-2">
        <UiLabel for="password">Password</UiLabel>
        <UiInput id="password" v-model="password" type="password" required />
      </div>
      <p v-if="error" class="text-sm text-destructive">{{ error }}</p>
      <UiButton type="submit" class="w-full">Continue</UiButton>
    </form>
    <div class="mt-4 space-y-2 text-xs text-muted">
      <p v-if="demoMode">Demo RBAC personas (password <span class="font-medium text-ink">summit123</span>):</p>
      <p v-else>
        Seeded local admin: admin@summit.local / summit123. Domain data still uses the in-memory demo store;
        Layerbase holds auth (+ optional additive ERP tables).
      </p>
      <div v-if="demoMode" class="flex flex-wrap gap-2">
        <button
          v-for="u in demoUsers"
          :key="u.email"
          type="button"
          class="rounded-md border border-border px-2 py-1 text-[11px] hover:bg-secondary"
          @click="pickUser(u.email)"
        >
          {{ u.role }}
        </button>
      </div>
      <NuxtLink to="/auth/reset" class="text-brand-gold hover:underline">Forgot password</NuxtLink>
    </div>
  </UiCard>
</template>
