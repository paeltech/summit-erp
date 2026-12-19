<script setup lang="ts">
definePageMeta({ layout: 'app' })

const dialogOpen = ref(false)
const selectValue = ref('red')
const tabValue = ref('overview')
const formName = ref('Summit')
</script>

<template>
  <div class="space-y-4">
    <DomainPageHeader :crumbs="[{ label: 'System' }, { label: 'UI primitives' }]" title="UI primitives fixture" />

    <UiCard data-testid="ui-card" class="space-y-4 p-4">
      <div class="flex flex-wrap items-center gap-2">
        <UiButton data-testid="ui-button">Primary</UiButton>
        <UiBadge data-testid="ui-badge" status="success">Ready</UiBadge>
      </div>

      <div data-testid="ui-table">
        <UiTable>
          <UiTableHeader>
            <UiTableRow>
              <UiTableHead>SKU</UiTableHead>
              <UiTableHead>Name</UiTableHead>
            </UiTableRow>
          </UiTableHeader>
          <UiTableBody>
            <UiTableRow>
              <UiTableCell>SW-RED-750</UiTableCell>
              <UiTableCell>Red Blend</UiTableCell>
            </UiTableRow>
          </UiTableBody>
        </UiTable>
      </div>

      <div data-testid="ui-select">
        <UiSelect
          v-model="selectValue"
          :options="[
            { value: 'red', label: 'Red Blend' },
            { value: 'white', label: 'White Joy' },
          ]"
        />
      </div>

      <div data-testid="ui-tabs">
        <UiTabs
          v-model="tabValue"
          :tabs="[
            { value: 'overview', label: 'Overview' },
            { value: 'notes', label: 'Notes' },
          ]"
        >
          <template #overview>Overview panel</template>
          <template #notes>Notes panel</template>
        </UiTabs>
      </div>

      <div data-testid="ui-form">
        <UiForm>
          <UiFormField>
            <UiLabel for="fixture-name">Name</UiLabel>
            <UiInput id="fixture-name" v-model="formName" />
          </UiFormField>
        </UiForm>
      </div>

      <UiDialog v-model:open="dialogOpen" title="Fixture dialog" description="Required Dialog primitive.">
        <template #trigger>
          <UiButton data-testid="ui-dialog-open" variant="outline">Open dialog</UiButton>
        </template>
        <p data-testid="ui-dialog">Dialog content</p>
      </UiDialog>
    </UiCard>
  </div>
</template>
