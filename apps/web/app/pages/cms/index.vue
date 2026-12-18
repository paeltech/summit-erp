<script setup lang="ts">
definePageMeta({ layout: 'app' })
const api = useApiFetch()
const { data, error, refresh } = await useAsyncData('cms-products', () => api('/api/cms/products'))
</script>

<template>
  <div class="space-y-4">
    <DomainPageHeader
      title="CMS publishing"
      subtitle="Marketing content and public snapshots. ERP wine attributes stay locked."
    />
    <p v-if="error" class="text-sm text-status-danger-fg">{{ error.message }}</p>
    <UiCard class="p-4">
      <UiTable>
        <UiTableHeader>
          <UiTableRow>
            <UiTableHead>Product</UiTableHead>
            <UiTableHead>SKU</UiTableHead>
            <UiTableHead>ERP status</UiTableHead>
            <UiTableHead>Publish</UiTableHead>
          </UiTableRow>
        </UiTableHeader>
        <UiTableBody>
          <UiTableRow v-for="product in data?.products || []" :key="product.id">
            <UiTableCell>
              <NuxtLink :to="`/cms/products/${product.id}`" class="font-medium text-wine-red-blend">
                {{ product.name }}
              </NuxtLink>
            </UiTableCell>
            <UiTableCell>{{ product.sku }}</UiTableCell>
            <UiTableCell>
              <UiBadge>{{ product.status }}</UiBadge>
            </UiTableCell>
            <UiTableCell>{{ product.publishStatus }} · v{{ product.publishVersion }}</UiTableCell>
          </UiTableRow>
        </UiTableBody>
      </UiTable>
    </UiCard>
    <UiButton size="sm" variant="secondary" @click="refresh()">Refresh</UiButton>
  </div>
</template>
