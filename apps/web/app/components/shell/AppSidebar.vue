<script setup lang="ts">
import { ADMIN_SECTION, NAV_JOURNEYS, type NavSection } from '~/utils/nav'
import { iconForPath } from '~/utils/icons'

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
  const matches = siblings
    .filter((c) => route.path === c.to || route.path.startsWith(c.to + '/'))
    .sort((a, b) => b.to.length - a.to.length)
  return matches[0]?.to === to
}

const linkBase = 'block rounded-md px-2.5 py-1.5 text-[13px] transition-colors duration-150'
</script>

<template>
  <aside class="flex h-full w-[220px] shrink-0 flex-col border-r border-border bg-rail">
    <div class="border-b border-border px-3.5 py-4">
      <NuxtLink to="/" class="group block">
        <p class="text-[22px] font-semibold leading-none tracking-tight text-wine-red-blend">
          Summit
        </p>
        <p class="mt-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
          Wine Operating System
        </p>
      </NuxtLink>
    </div>

    <nav class="flex-1 space-y-3 overflow-y-auto px-2 py-3">
      <NuxtLink
        to="/"
        :class="[
          linkBase,
          'flex items-center gap-2',
          route.path === '/'
            ? 'bg-shell font-semibold text-ink'
            : 'text-ink/75 hover:bg-shell hover:text-ink',
        ]"
      >
        <DomainIcon name="home" class="size-3.5 shrink-0 opacity-80" />
        Home
      </NuxtLink>

      <div v-for="journey in visibleJourneys" :key="journey.name">
        <p class="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
          {{ journey.name }}
        </p>
        <div class="space-y-0.5">
          <div v-for="section in journey.sections" :key="section.to">
            <div class="flex items-center gap-0.5">
              <NuxtLink
                :to="section.to"
                :class="[
                  linkBase,
                  'flex min-w-0 flex-1 items-center gap-2',
                  isActive(section.to)
                    ? 'bg-shell font-semibold text-ink'
                    : 'text-ink/75 hover:bg-shell hover:text-ink',
                ]"
              >
                <DomainIcon :name="iconForPath(section.to)" class="size-3.5 shrink-0 opacity-80" />
                <span class="truncate">{{ section.label }}</span>
              </NuxtLink>
              <button
                v-if="section.children?.length"
                type="button"
                class="rounded-md px-1.5 py-1 text-muted transition hover:bg-shell hover:text-ink"
                :aria-expanded="!!open[sectionKey(section)]"
                :aria-label="`Toggle ${section.label} sub-pages`"
                @click="toggle(section)"
              >
                <span
                  class="inline-block text-[10px] transition-transform duration-150"
                  :class="open[sectionKey(section)] ? 'rotate-90' : ''"
                >▸</span>
              </button>
            </div>
            <div
              v-if="section.children?.length && open[sectionKey(section)]"
              class="ml-2 space-y-0.5 border-l border-border py-0.5 pl-2"
            >
              <NuxtLink
                v-for="child in section.children"
                :key="child.to"
                :to="child.to"
                :class="[
                  linkBase,
                  'text-[12px]',
                  childActive(child.to, section.children)
                    ? 'bg-secondary font-semibold text-ink'
                    : 'text-muted hover:bg-shell hover:text-ink',
                ]"
              >
                {{ child.label }}
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>

      <div v-if="showAdmin">
        <p class="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">Shared</p>
        <div class="flex items-center gap-0.5">
          <NuxtLink
            :to="ADMIN_SECTION.to"
            :class="[
              linkBase,
              'flex min-w-0 flex-1 items-center gap-2',
              isActive('/admin')
                ? 'bg-shell font-semibold text-ink'
                : 'text-ink/75 hover:bg-shell hover:text-ink',
            ]"
          >
            <DomainIcon name="admin" class="size-3.5 shrink-0 opacity-80" />
            <span class="truncate">{{ ADMIN_SECTION.label }}</span>
          </NuxtLink>
          <button
            type="button"
            class="rounded-md px-1.5 py-1 text-muted transition hover:bg-shell hover:text-ink"
            :aria-expanded="!!open[ADMIN_SECTION.to]"
            aria-label="Toggle Administration sub-pages"
            @click="toggle(ADMIN_SECTION)"
          >
            <span
              class="inline-block text-[10px] transition-transform duration-150"
              :class="open[ADMIN_SECTION.to] ? 'rotate-90' : ''"
            >▸</span>
          </button>
        </div>
        <div v-if="open[ADMIN_SECTION.to]" class="ml-2 space-y-0.5 border-l border-border py-0.5 pl-2">
          <NuxtLink
            v-for="child in ADMIN_SECTION.children"
            :key="child.to"
            :to="child.to"
            :class="[
              linkBase,
              'text-[12px]',
              childActive(child.to, ADMIN_SECTION.children || [])
                ? 'bg-secondary font-semibold text-ink'
                : 'text-muted hover:bg-shell hover:text-ink',
            ]"
          >
            {{ child.label }}
          </NuxtLink>
        </div>
      </div>
    </nav>

    <div class="border-t border-border p-2.5">
      <div class="rounded-md border border-border bg-shell px-2.5 py-2">
        <p class="truncate text-[13px] font-semibold text-ink">{{ user?.name }}</p>
        <p class="truncate text-[11px] capitalize text-muted">
          {{ user?.role?.replaceAll('_', ' ') }} · Moshi
        </p>
        <UiButton variant="ghost" size="sm" class="mt-1.5 h-7 w-full justify-start px-0 text-xs" @click="logout">
          Sign out
        </UiButton>
      </div>
    </div>
  </aside>
</template>
