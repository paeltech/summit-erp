import { expect, test } from '@playwright/test'

test('fixture page mounts required shadcn primitives', async ({ page }) => {
  await page.goto('/auth/sign-in')
  await page.getByLabel('Email').fill('admin@summit.local')
  await page.getByLabel('Password').fill('summit123')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).not.toHaveURL(/\/auth\/sign-in/)
  await expect(page).toHaveURL(/\/$/)

  await page.goto('/system/ui-primitives')
  await expect(page.getByTestId('ui-button')).toBeVisible()
  await expect(page.getByTestId('ui-card')).toBeVisible()
  await expect(page.getByTestId('ui-table')).toBeVisible()
  await expect(page.getByTestId('ui-badge')).toBeVisible()
  await expect(page.getByTestId('ui-tabs')).toBeVisible()
  await expect(page.getByTestId('ui-select')).toBeVisible()
  await expect(page.getByTestId('ui-form')).toBeVisible()

  await page.getByTestId('ui-dialog-open').click()
  await expect(page.getByTestId('ui-dialog')).toBeVisible()
})
