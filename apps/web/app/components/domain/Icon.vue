<script setup lang="ts">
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
  Settings,
  ShoppingCart,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Warehouse,
  Wrench,
} from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    name: SummitIconName
    class?: string
  }>(),
  { class: 'size-4' },
)

const map = {
  home: Home,
  procurement: ShoppingCart,
  quality: FlaskConical,
  inventory: Warehouse,
  production: Factory,
  trace: GitBranch,
  crm: Users,
  fulfillment: Truck,
  finance: Wallet,
  maintenance: Wrench,
  workforce: HardHat,
  analytics: BarChart3,
  admin: Settings,
  alert: AlertTriangle,
  check: CheckCircle2,
  trending: TrendingUp,
  search: Search,
  inbox: Inbox,
  approvals: ClipboardCheck,
  collections: Wallet,
  receiving: Package,
  chart: BarChart3,
} as const

const Comp = computed(() => map[props.name] || BarChart3)
</script>

<template>
  <component :is="Comp" :class="props.class" aria-hidden="true" />
</template>
