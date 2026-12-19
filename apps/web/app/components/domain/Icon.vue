<script setup lang="ts">
/**
 * SSR-safe Lucide icons (SEN-19).
 *
 * Root cause: dynamic `<component :is="LucideIcon">` during Nuxt SSR leaves
 * Lucide's internal refs without a rendering instance
 * (`TypeError: null is not an object (evaluating 'currentRenderingInstance.ce')`).
 * Explicit static components avoid that path.
 */
import type { SummitIconName } from '~/utils/icons'
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  FlaskConical,
  GitBranch,
  HardHat,
  Home,
  Inbox,
  Package,
  Search,
  Newspaper,
  Settings,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Warehouse,
  Wrench,
} from 'lucide-vue-next'

withDefaults(
  defineProps<{
    name: SummitIconName
    class?: string
  }>(),
  { class: 'size-4' },
)
</script>

<template>
  <Home v-if="name === 'home'" :class="$props.class" aria-hidden="true" />
  <ShoppingCart v-else-if="name === 'procurement'" :class="$props.class" aria-hidden="true" />
  <FlaskConical v-else-if="name === 'quality'" :class="$props.class" aria-hidden="true" />
  <Warehouse v-else-if="name === 'inventory'" :class="$props.class" aria-hidden="true" />
  <Factory v-else-if="name === 'production'" :class="$props.class" aria-hidden="true" />
  <GitBranch v-else-if="name === 'trace'" :class="$props.class" aria-hidden="true" />
  <Users v-else-if="name === 'crm'" :class="$props.class" aria-hidden="true" />
  <Truck v-else-if="name === 'fulfillment'" :class="$props.class" aria-hidden="true" />
  <Wallet v-else-if="name === 'finance' || name === 'collections'" :class="$props.class" aria-hidden="true" />
  <Wrench v-else-if="name === 'maintenance'" :class="$props.class" aria-hidden="true" />
  <HardHat v-else-if="name === 'workforce'" :class="$props.class" aria-hidden="true" />
  <BarChart3 v-else-if="name === 'analytics' || name === 'chart'" :class="$props.class" aria-hidden="true" />
  <Settings v-else-if="name === 'admin'" :class="$props.class" aria-hidden="true" />
  <Newspaper v-else-if="name === 'cms'" :class="$props.class" aria-hidden="true" />
  <AlertTriangle v-else-if="name === 'alert'" :class="$props.class" aria-hidden="true" />
  <CheckCircle2 v-else-if="name === 'check'" :class="$props.class" aria-hidden="true" />
  <TrendingUp v-else-if="name === 'trending'" :class="$props.class" aria-hidden="true" />
  <Search v-else-if="name === 'search'" :class="$props.class" aria-hidden="true" />
  <Inbox v-else-if="name === 'inbox'" :class="$props.class" aria-hidden="true" />
  <ClipboardCheck v-else-if="name === 'approvals'" :class="$props.class" aria-hidden="true" />
  <Package v-else-if="name === 'receiving'" :class="$props.class" aria-hidden="true" />
  <BarChart3 v-else :class="$props.class" aria-hidden="true" />
</template>
