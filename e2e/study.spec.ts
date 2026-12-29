import { expect, test } from '@playwright/test';
import { checkLayout, desktopOnly, press, setGoal } from './controls';

test('change locale on card three, reload, then review just one card', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('.deck-tile')).toHaveCount(3);
  await checkLayout(page);
  await setGoal(page, 3);
  await press(page, 'Bắt đầu học');
  const word = page.locator('.recall h2');
  await expect(word).toHaveText('air conditioner');
  await checkLayout(page);
  await press(page, 'Lật thẻ');
  await expect(page.locator('.answer h3')).toHaveText('máy điều hoà');
  await press(page, 'Cần ôn');
  await press(page, 'Lật thẻ');
  await press(page, 'Đã nhớ');
  await press(page, 'Lật thẻ');
  await expect(page.locator('.study-progress')).toHaveText('Thẻ 3/3');
  const lastWord = await word.innerText();
  const meaning = await page.locator('.answer h3').innerText();
  const language = page.locator('header select');
  for (const locale of ['en', 'vi', 'en']) {
    await language.selectOption(locale);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('.study-progress')).toHaveText(locale === 'en' ? 'Card 3 of 3' : 'Thẻ 3/3');
    await expect(word).toHaveText(lastWord);
    await expect(page.locator('.answer h3')).toHaveText(meaning);
    await checkLayout(page);
  }
  await page.reload();
  await expect(page.locator('.study-progress')).toHaveText('Card 3 of 3');
  await expect(word).toHaveText(lastWord);
  await press(page, 'Flip card');
  await press(page, 'Got it');
  await expect(page.locator('.results')).toContainText('2 of 3');
  await press(page, 'Review missed cards');
  await expect(page.locator('.study-progress')).toHaveText('Card 1 of 1');
  await expect(word).toHaveText('air conditioner');
  await press(page, 'Flip card');
  await press(page, 'Got it');
  await expect(page.locator('.results')).toContainText('every card');
  await expect(page.getByRole('button', { name: 'Review missed cards' })).toHaveCount(0);
  await press(page, 'Back home', 'link');
  await expect(page.locator('.goal-row')).toContainText('3 / 3 cards');
  await expect(page.locator('.deck-tile').first()).toContainText('3/51');
  await expect(page.locator('.deck-tile').first()).toContainText('Appliances');
  expect(errors).toEqual([]);
});

test('only fetch a requested hint, reuse it and localize its description', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/images/')) requests.push(request.url());
  });
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  await expect(page.locator('.recall h2')).toHaveText('air conditioner');
  const image = page.locator('.visual img');
  await expect(image).toHaveCount(0);
  expect(requests).toHaveLength(0);
  await press(page, 'Gợi ý bằng ảnh');
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const hintUrl = await image.getAttribute('src');
  const description = await image.getAttribute('alt');
  expect(description).toBeTruthy();
  await expect(page.locator('.answer')).toHaveCount(0);
  await press(page, 'Lật thẻ');
  await page.locator('header select').selectOption('en');
  await expect(page.locator('.answer h3')).toHaveText('máy điều hoà');
  await expect(image).toHaveAttribute('src', hintUrl!);
  await expect(image).not.toHaveAttribute('alt', description!);
  expect(requests).toHaveLength(1);
  await press(page, 'Photo information');
  await expect(page.locator('.photo-credit a')).toHaveCount(2);
  await press(page, 'Got it');
  await expect(image).toHaveCount(0);
});

test('blocked storage and broken pictures do not prevent study', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { get: () => { throw new Error('blocked'); } });
    Object.defineProperty(window, 'localStorage', { get: () => { throw new Error('blocked'); } });
  });
  await page.route('**/images/**', route => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toHaveText(/Không thể lưu/);
  await press(page, 'Bắt đầu học');
  await press(page, 'Gợi ý bằng ảnh');
  await expect(page.locator('.missing-photo')).toHaveText('Không tải được ảnh');
  await press(page, 'Lật thẻ');
  await expect(page.locator('.answer h3')).toBeVisible();
  await press(page, 'Đã nhớ');
  await expect(page.locator('.study-progress')).toHaveText('Thẻ 2/20');
  await page.locator('header select').selectOption('en');
  await expect(page.getByRole('alert')).toContainText('Unable to save');
});

test('complete a session by keyboard only', async ({ page }) => {
  desktopOnly();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/');
  await expect(button('Đổi mục tiêu')).toBeVisible();
  for (let index = 0; index < 15 && !await button('Đổi mục tiêu').evaluate(el => el === document.activeElement); index++) {
    await page.keyboard.press('Tab');
  }
  await expect(button('Đổi mục tiêu')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('spinbutton')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('2');
  await page.keyboard.press('Enter');
  await expect(button('Đổi mục tiêu')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(button('Bắt đầu học')).toBeFocused();
  await page.keyboard.press('Enter');
  for (let index = 0; index < 2; index++) {
    await expect(button('Lật thẻ')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(button('Cần ôn')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(button('Đã nhớ')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.results')).toContainText('Bạn đã nhớ tất cả');
});
