<script setup lang="ts">
import { ADMIN_SECTION, NAV_JOURNEYS, type NavSection } from '~/utils/nav'

const { user, logout, can } = useSession()
const route = useRoute()

function sectionVisible(section: NavSection) {
  if (!section.permission) return true
  return can(section.permission)
}

const visibleJourneys = computed(() =>
  NAV_JOURNEYS.map((journey) => ({
    ...journey,
    sections: journey.sections.filter(sectionVisible),
  })).filter((j) => j.sections.length > 0),
)

const showAdmin = computed(() => can('admin.*'))

/** Sections expanded in the rail (auto-open active branch). */
const open = ref<Record<string, boolean>>({})

function isActive(to: string) {
  return route.path === to || route.path.startsWith(to + '/')
}

function sectionKey(section: NavSection) {
  return section.to
}

function ensureOpenForRoute() {
  for (const journey of NAV_JOURNEYS) {
    for (const section of journey.sections) {
      if (isActive(section.to)) open.value[sectionKey(section)] = true
    }
  }
  if (isActive('/admin')) open.value[ADMIN_SECTION.to] = true
}

watch(
  () => route.path,
  () => ensureOpenForRoute(),
  { immediate: true },
)

function toggle(section: NavSection) {
  const key = sectionKey(section)
  open.value[key] = !open.value[key]
}

function childActive(to: string, siblings: { to: string }[]) {
  if (route.path === to) return true
  // Prefer longest matching child so overview doesn't steal detail routes
  const matches = siblings
    .filter((c) => route.path === c.to || route.path.startsWith(c.to + '/'))
    .sort((a, b) => b.to.length - a.to.length)
  return matches[0]?.to === to
}
</script>

<template>
  <aside class="flex h-full w-[232px] shrink-0 flex-col border-r border-border bg-secondary/60">
    <div class="border-b border-border px-4 py-5">
      <NuxtLink to="/" class="block">
        <p class="text-lg font-medium tracking-tight text-ink">Summit</p>
        <p class="text-xs text-muted">Wine Operating System</p>
      </NuxtLink>
    </div>
    <nav class="flex-1 space-y-4 overflow-y-auto px-2 py-4">
      <NuxtLink
        to="/"
        class="mx-1 mb-1 block rounded-md px-2 py-1.5 text-sm transition"
        :class="route.path === '/' ? 'bg-accent text-accent-foreground' : 'text-ink/80 hover:bg-surface'"
      >
        Home
      </NuxtLink>

      <div v-for="journey in visibleJourneys" :key="journey.name">
        <p class="mb-1.5 px-2 text-[11px] uppercase tracking-wide text-muted">{{ journey.name }}</p>
        <div class="space-y-0.5">
          <div v-for="section in journey.sections" :key="section.to">
            <div class="flex items-center gap-0.5">
              <NuxtLink
                :to="section.to"
                class="min-w-0 flex-1 rounded-md px-2 py-1.5 text-sm transition"
                :class="isActive(section.to) ? 'bg-accent/80 text-accent-foreground' : 'text-ink/80 hover:bg-surface'"
              >
                {{ section.label }}
              </NuxtLink>
              <button
                v-if="section.children?.length"
                type="button"
                class="rounded-md px-1.5 py-1 text-muted hover:bg-surface hover:text-ink"
                :aria-expanded="!!open[sectionKey(section)]"
                :aria-label="`Toggle ${section.label} sub-pages`"
                @click="toggle(section)"
              >
                <span class="inline-block text-[10px] transition-transform" :class="open[sectionKey(section)] ? 'rotate-90' : ''">▸</span>
              </button>
            </div>
            <div v-if="section.children?.length && open[sectionKey(section)]" class="ml-2 space-y-0.5 border-l border-border py-0.5 pl-2">
              <NuxtLink
                v-for="child in section.children"
                :key="child.to"
                :to="child.to"
                class="block rounded-md px-2 py-1 text-[13px] transition"
                :class="
                  childActive(child.to, section.children)
                    ? 'bg-surface font-medium text-ink shadow-sm'
                    : 'text-muted hover:bg-surface/80 hover:text-ink'
                "
              >
                {{ child.label }}
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>

      <div v-if="showAdmin">
        <p class="mb-1.5 px-2 text-[11px] uppercase tracking-wide text-muted">Shared</p>
        <div class="flex items-center gap-0.5">
          <NuxtLink
            :to="ADMIN_SECTION.to"
            class="min-w-0 flex-1 rounded-md px-2 py-1.5 text-sm transition"
            :class="isActive('/admin') ? 'bg-accent/80 text-accent-foreground' : 'text-ink/80 hover:bg-surface'"
          >
            {{ ADMIN_SECTION.label }}
          </NuxtLink>
          <button
            type="button"
            class="rounded-md px-1.5 py-1 text-muted hover:bg-surface hover:text-ink"
            :aria-expanded="!!open[ADMIN_SECTION.to]"
            aria-label="Toggle Administration sub-pages"
            @click="toggle(ADMIN_SECTION)"
          >
            <span class="inline-block text-[10px] transition-transform" :class="open[ADMIN_SECTION.to] ? 'rotate-90' : ''">▸</span>
          </button>
        </div>
        <div v-if="open[ADMIN_SECTION.to]" class="ml-2 space-y-0.5 border-l border-border py-0.5 pl-2">
          <NuxtLink
            v-for="child in ADMIN_SECTION.children"
            :key="child.to"
            :to="child.to"
            class="block rounded-md px-2 py-1 text-[13px] transition"
            :class="
              childActive(child.to, ADMIN_SECTION.children || [])
                ? 'bg-surface font-medium text-ink shadow-sm'
                : 'text-muted hover:bg-surface/80 hover:text-ink'
            "
          >
            {{ child.label }}
          </NuxtLink>
        </div>
      </div>
    </nav>
    <div class="border-t border-border p-3">
      <div class="rounded-lg bg-surface p-3">
        <p class="text-sm font-medium text-ink">{{ user?.name }}</p>
        <p class="text-xs capitalize text-muted">{{ user?.role?.replaceAll('_', ' ') }} · Moshi</p>
        <UiButton variant="ghost" size="sm" class="mt-2 w-full justify-start px-0" @click="logout">Sign out</UiButton>
      </div>
    </div>
  </aside>
</template>
