import { expect, test } from '@playwright/test';
import { checkLayout, press } from './controls';

test('switch between light and dark themes from settings and keep the choice', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await checkLayout(page);

  await press(page, 'Cài đặt');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await checkLayout(page);

  // Pick the dark theme.
  await page.getByRole('radio', { name: /Tối/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(dialog).toBeVisible();
  await checkLayout(page);

  // The study flow still works in dark mode.
  await press(page, 'Đóng');
  await press(page, 'Bắt đầu học');
  await expect(page.locator('.flashcard')).toBeVisible();
  await checkLayout(page);

  // Reload keeps the stored theme.
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await checkLayout(page);

  // Switch back to light.
  await press(page, 'Cài đặt');
  await page.getByRole('radio', { name: /Sáng/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await press(page, 'Đóng');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
