<script setup lang="ts">
definePageMeta({ layout: 'app' })
const api = useApiFetch()
const route = useRoute()
const { can } = useSession()
const { data, error, refresh } = await useAsyncData(
  `cms-workbench-${route.params.id}`,
  () => api(`/api/cms/products/${route.params.id}`),
)

const form = reactive({
  marketingDescription: '',
  tastingNotes: '',
  foodPairing: '',
  servingRecommendations: '',
  seoTitle: '',
  seoDescription: '',
})
const preview = ref<Record<string, unknown> | null>(null)
const saveError = ref('')
const dialogOpen = ref(false)
const file = ref<File | null>(null)

watch(
  data,
  (value) => {
    if (!value?.content) return
    form.marketingDescription = value.content.marketingDescription || ''
    form.tastingNotes = value.content.tastingNotes || ''
    form.foodPairing = value.content.foodPairing || ''
    form.servingRecommendations = value.content.servingRecommendations || ''
    form.seoTitle = value.content.seoTitle || ''
    form.seoDescription = value.content.seoDescription || ''
  },
  { immediate: true },
)

async function saveContent() {
  saveError.value = ''
  try {
    await api(`/api/cms/products/${route.params.id}/content`, { method: 'PUT', body: { ...form } })
    await refresh()
  } catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }; message?: string }
    saveError.value = err?.data?.statusMessage || err?.message || 'Save failed'
    dialogOpen.value = true
  }
}

async function uploadMedia() {
  if (!file.value) return
  const body = new FormData()
  body.append('file', file.value)
  body.append('alt', data.value?.erp?.name || 'Product photo')
  body.append('approved', 'true')
  await api(`/api/cms/products/${route.params.id}/media`, { method: 'POST', body })
  await refresh()
}

async function runPreview() {
  preview.value = await api(`/api/cms/products/${route.params.id}/preview`, { method: 'POST' })
}

async function publish() {
  saveError.value = ''
  try {
    await api(`/api/cms/products/${route.params.id}/publish`, { method: 'POST' })
    await refresh()
  } catch (e: unknown) {
    const err = e as { data?: { statusMessage?: string }; message?: string }
    saveError.value = err?.data?.statusMessage || err?.message || 'Publish failed'
    dialogOpen.value = true
  }
}

async function unpublish() {
  await api(`/api/cms/products/${route.params.id}/unpublish`, { method: 'POST' })
  await refresh()
}

function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  file.value = input.files?.[0] || null
  if (file.value) void uploadMedia()
}
</script>

<template>
  <div v-if="error" class="space-y-4">
    <p class="text-sm text-status-danger-fg">{{ error.message }}</p>
    <UiButton size="sm" variant="secondary" @click="refresh()">Retry</UiButton>
  </div>
  <div v-else-if="data" class="space-y-4">
    <DomainPageHeader
      :title="data.erp.name"
      subtitle="Locked ERP master fields and editable CMS marketing content."
    />

    <div class="grid gap-4 lg:grid-cols-2">
      <UiCard class="space-y-3 p-4">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold">ERP master</h2>
          <UiBadge>Locked</UiBadge>
        </div>
        <UiFormField>
          <UiLabel>SKU</UiLabel>
          <UiInput data-testid="cms-locked-sku" :model-value="data.erp.sku" disabled />
        </UiFormField>
        <UiFormField>
          <UiLabel>Brand</UiLabel>
          <UiInput data-testid="cms-locked-brand" :model-value="data.erp.brand || ''" disabled />
        </UiFormField>
        <UiFormField>
          <UiLabel>Vintage</UiLabel>
          <UiInput data-testid="cms-locked-vintage" :model-value="data.erp.vintage || ''" disabled />
        </UiFormField>
        <UiFormField>
          <UiLabel>Origin</UiLabel>
          <UiInput data-testid="cms-locked-origin" :model-value="data.erp.origin || ''" disabled />
        </UiFormField>
        <UiFormField>
          <UiLabel>ABV</UiLabel>
          <UiInput data-testid="cms-locked-abv" :model-value="data.erp.abv != null ? String(data.erp.abv) : ''" disabled />
        </UiFormField>
        <UiFormField>
          <UiLabel>Fill (ml)</UiLabel>
          <UiInput data-testid="cms-locked-fill" :model-value="data.erp.fillMl != null ? String(data.erp.fillMl) : ''" disabled />
        </UiFormField>
      </UiCard>

      <UiCard class="space-y-3 p-4">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-semibold">CMS content</h2>
          <UiBadge>{{ data.publish.status }} · v{{ data.publish.publishVersion }}</UiBadge>
        </div>
        <UiFormField>
          <UiLabel>Marketing description</UiLabel>
          <UiTextarea data-testid="cms-marketing-description" v-model="form.marketingDescription" />
        </UiFormField>
        <UiFormField>
          <UiLabel>Tasting notes</UiLabel>
          <UiTextarea v-model="form.tastingNotes" />
        </UiFormField>
        <UiFormField>
          <UiLabel>Food pairing</UiLabel>
          <UiInput v-model="form.foodPairing" />
        </UiFormField>
        <UiFormField>
          <UiLabel>Serving recommendations</UiLabel>
          <UiInput v-model="form.servingRecommendations" />
        </UiFormField>
        <UiFormField>
          <UiLabel>SEO title</UiLabel>
          <UiInput v-model="form.seoTitle" />
        </UiFormField>
        <UiFormField>
          <UiLabel>SEO description</UiLabel>
          <UiTextarea v-model="form.seoDescription" />
        </UiFormField>
        <UiFormField>
          <UiLabel>Approved photography</UiLabel>
          <input data-testid="cms-media-file" type="file" accept="image/*" @change="onFile">
        </UiFormField>
        <div class="flex flex-wrap gap-2">
          <UiButton v-if="can('cms.write')" data-testid="cms-save-content" size="sm" @click="saveContent">Save content</UiButton>
          <UiButton data-testid="cms-preview" size="sm" variant="secondary" @click="runPreview">Preview</UiButton>
          <UiButton v-if="can('cms.publish')" data-testid="cms-publish" size="sm" @click="publish">Publish</UiButton>
          <UiButton v-if="can('cms.publish')" size="sm" variant="secondary" @click="unpublish">Unpublish</UiButton>
        </div>
      </UiCard>
    </div>

    <UiCard v-if="preview" class="p-4">
      <h2 class="mb-2 text-sm font-semibold">Preview candidate</h2>
      <pre class="overflow-auto text-xs">{{ preview }}</pre>
    </UiCard>

    <UiDialog v-model:open="dialogOpen" title="CMS validation">
      <p class="text-sm">{{ saveError }}</p>
    </UiDialog>
  </div>
</template>
