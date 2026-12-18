import { expect, test } from '@playwright/test'

test('admin signs in and lands on home with Make / Sell / Run journeys', async ({ page }) => {
  await page.goto('/auth/sign-in')
  await page.getByLabel('Email').fill('admin@summit.local')
  await page.getByLabel('Password').fill('summit123')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page).not.toHaveURL(/\/auth\/sign-in/)
  await expect(page).toHaveURL(/\/$/)
  const nav = page.getByRole('complementary')
  await expect(nav.getByText('Make & Trace')).toBeVisible()
  await expect(nav.getByText('Sell & Settle')).toBeVisible()
  await expect(nav.getByText('Run & Improve')).toBeVisible()
})
