<script setup lang="ts">
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'
import { cn } from '../../../lib/utils'

const model = defineModel<string>({ default: '' })

defineProps<{
  tabs: Array<{ value: string; label: string }>
  class?: string
}>()
</script>

<template>
  <TabsRoot v-model="model" data-slot="tabs" :class="cn('w-full', $props.class)">
    <TabsList class="inline-flex h-9 items-center rounded-md bg-secondary p-1 text-muted">
      <TabsTrigger
        v-for="tab in tabs"
        :key="tab.value"
        :value="tab.value"
        class="inline-flex items-center rounded-sm px-3 py-1 text-sm font-medium data-[state=active]:bg-surface data-[state=active]:text-ink"
      >
        {{ tab.label }}
      </TabsTrigger>
    </TabsList>
    <TabsContent v-for="tab in tabs" :key="tab.value" :value="tab.value" class="mt-3">
      <slot :name="tab.value" />
    </TabsContent>
  </TabsRoot>
</template>
