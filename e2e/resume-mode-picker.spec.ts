import { expect, test } from '@playwright/test';
import { checkLayout, press, setGoal } from './controls';

test('resume a saved session shows the mode picker again', async ({ page }) => {
  await page.goto('/');
  await setGoal(page, 5);
  await press(page, 'Bắt đầu học');

  // Answer card 1 correctly, then leave mid-session.
  await page.getByRole('textbox').fill('air conditioner');
  await press(page, 'Kiểm tra');
  await press(page, 'Tiếp theo');
  await expect(page.locator('.study-progress')).toHaveText('Thẻ 2/5');
  await press(page, 'Tạm dừng', 'link');

  // The hero now offers resume; opening it must show the mode picker.
  await press(page, 'Tiếp tục học');
  const picker = page.getByRole('group', { name: 'Cách trả lời' });
  await expect(picker).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nhập', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nói', exact: true })).toBeVisible();
  await checkLayout(page);

  // Switching to speak mode collapses the picker for the session view.
  await press(page, 'Nói');
  await expect(picker).toHaveCount(0);
});
