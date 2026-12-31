import { expect, test } from '@playwright/test';
import { applianceCardCount, bundledDeckCount, checkLayout, desktopOnly, press, setGoal } from './controls';

test('answer two cards, skip the third, switch languages, reload and review just the skip', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('.deck-tile')).toHaveCount(bundledDeckCount);
  await checkLayout(page);
  await setGoal(page, 3);
  await press(page, 'Bắt đầu học');
  const input = page.getByRole('textbox');
  const word = page.locator('.answer h2');
  const counter = page.locator('.correct-count');
  await expect(input).toHaveValue('');
  await checkLayout(page);
  for (const answer of ['  AIR   conditioner ', 'antenna']) {
    await expect(counter).toContainText('0/20');
    await input.fill(answer);
    await press(page, 'Kiểm tra');
    await expect(page.locator('.answer .correct')).toContainText('Đã học');
    await expect(counter).toContainText('1/20');
    await expect(input).toHaveCount(0);
    await press(page, 'Tiếp theo');
  }
  await expect(page.locator('.study-progress')).toHaveText('Thẻ 3/3');
  await press(page, 'Lật thẻ');
  await expect(word).toHaveText('blender');
  await expect(page.locator('.skipped')).toHaveText('Đã bỏ qua');
  const meaning = await page.locator('.answer h3').innerText();
  for (const locale of ['en', 'vi', 'en']) {
    await page.locator('header select').selectOption(locale);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('.study-progress')).toHaveText(locale === 'en' ? 'Card 3 of 3' : 'Thẻ 3/3');
    await expect(word).toHaveText('blender');
    await expect(page.locator('.answer h3')).toHaveText(meaning);
    await checkLayout(page);
  }
  await page.reload();
  await expect(page.locator('.study-progress')).toHaveText('Card 3 of 3');
  await expect(word).toHaveText('blender');
  await expect(counter).toHaveText('0/20 correct');
  await expect(input).toHaveCount(0);
  await press(page, 'Next');
  await expect(page.locator('.results')).toContainText('2 of 3');
  await expect(page.locator('.totals b')).toHaveText(['2', '0', '1']);
  await press(page, 'Review skipped cards');
  await expect(page.locator('.study-progress')).toHaveText('Card 1 of 1');
  await expect(word).toHaveCount(0);
  await input.fill('blender');
  await press(page, 'Check');
  await expect(counter).toHaveText('1/20 correct');
  await press(page, 'Next');
  await expect(page.locator('.results')).toContainText('1 of 1');
  await expect(page.getByRole('button', { name: 'Review skipped cards' })).toHaveCount(0);
  await press(page, 'Back home', 'link');
  await expect(page.locator('.goal-row')).toContainText('3 / 3 cards');
  await expect(page.locator('.deck-tile').first()).toContainText(`0/${applianceCardCount}`);
  await press(page, 'Open Appliances', 'link');
  const filter = page.getByRole('combobox', { name: 'Filter by status' });
  await filter.selectOption('learned');
  await expect(page.locator('.word-list strong')).toHaveText(['air conditioner', 'antenna', 'blender']);
  await checkLayout(page);
  await filter.selectOption('known');
  await expect(page.locator('.word-list li')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('show just the current picture, validate attempts, toggle IPA and reuse the image', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/images/')) requests.push(request.url());
  });
  await page.goto('/');
  await expect(page.locator('.deck-tile')).toHaveCount(bundledDeckCount);
  expect(requests).toHaveLength(0);
  await press(page, 'Học bộ Thiết bị gia dụng');
  const image = page.locator('.visual img');
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const imageUrl = await image.getAttribute('src');
  await expect(image).toHaveAttribute('alt', 'Ảnh để đoán từ tiếng Anh');
  await expect(page.locator('.flashcard')).not.toContainText(/air conditioner|máy điều hoà/i);
  await expect(page.locator('.ipa')).toHaveCount(0);
  const input = page.getByRole('textbox');
  await input.fill('   ');
  await press(page, 'Kiểm tra');
  await expect(page.getByRole('alert')).toContainText('Hãy nhập');
  await input.fill('fan');
  await press(page, 'Kiểm tra');
  await expect(page.getByRole('alert')).toContainText('Chưa đúng');
  await press(page, 'Gợi ý bằng phiên âm');
  await expect(page.locator('.ipa')).toHaveText('/ˈɛr kənˈdɪʃənər/');
  await expect(page.locator('.answer')).toHaveCount(0);
  await page.locator('header select').selectOption('en');
  await expect(image).toHaveAttribute('alt', 'Picture for guessing the English word');
  await expect(input).toHaveValue('fan');
  await expect(page.getByRole('alert')).toContainText('Not quite');
  await expect(page.locator('.correct-count')).toHaveText('0/20 correct');
  await checkLayout(page);
  await press(page, 'Hide IPA hint');
  await expect(page.locator('.ipa')).toHaveCount(0);
  await press(page, 'Flip card');
  await expect(page.locator('.answer h2')).toHaveText('air conditioner');
  await expect(page.locator('.answer h3')).toHaveText('máy điều hoà');
  await expect(page.locator('.answer .ipa')).toBeVisible();
  await expect(image).toHaveAttribute('src', imageUrl!);
  expect(requests).toHaveLength(1);
  await press(page, 'Photo information');
  await expect(page.locator('.photo-credit a')).toHaveCount(2);
  await press(page, 'Next');
  await expect(image).not.toHaveAttribute('src', imageUrl!);
  await expect(input).toHaveValue('');
  await expect(page.locator('.ipa')).toHaveCount(0);
});

test('long photo credits stay inside the card after rotating a small phone', async ({ page }) => {
  await page.goto('/');
  const language = page.locator('header select');
  await language.selectOption('en');
  await press(page, 'Open Shopping and Services', 'link');
  await page.getByRole('searchbox').fill('bank');
  await expect(page.locator('.word-list strong')).toHaveText(['bank']);
  await press(page, 'Study these cards');
  await press(page, 'Flip card');
  await press(page, 'Photo information');
  const credit = page.locator('.attribution');
  await expect(credit.getByRole('link')).toHaveCount(2);
  for (const [width, height] of [[320, 568], [568, 320]]) {
    await page.setViewportSize({ width, height });
    for (const locale of ['vi', 'en']) {
      await language.selectOption(locale);
      await page.evaluate(() => window.scrollTo(0, 0));
      await checkLayout(page);
      await expect(page.locator('.study-actions button')).toBeInViewport({ ratio: 1 });
      const overflowPx = await page.locator('.flashcard').evaluate(card => card.scrollHeight - card.clientHeight);
      expect(overflowPx).toBeLessThanOrEqual(1);
      await credit.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await expect(credit).toBeInViewport({ ratio: 1 });
    }
  }
  await press(page, 'Photo information');
  await expect(credit).toHaveCount(0);
  await expect(page.locator('.answer h2')).toHaveText('bank');
});

test('opening an IPA hint keeps the study controls on screen on small phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await press(page, 'Bắt đầu học');
  await press(page, 'Gợi ý bằng phiên âm');
  for (const [width, height] of [[320, 568], [568, 320], [375, 667], [393, 727]]) {
    await page.setViewportSize({ width, height });
    for (const locale of ['vi', 'en']) {
      await page.locator('header select').selectOption(locale);
      await page.evaluate(() => window.scrollTo(0, 0));
      await checkLayout(page);
      await expect(page.locator('.ipa')).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole('textbox')).toBeInViewport({ ratio: 1 });
      for (const button of await page.locator('.study-actions button').all()) {
        await expect(button).toBeInViewport({ ratio: 1 });
      }
    }
  }
});

test('mastery needs twenty separate correct entries even with a one-card daily goal', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await setGoal(page, 1);
  await press(page, 'Bắt đầu học');
  const counter = page.locator('.correct-count');
  for (let attempt = 1; attempt <= 20; attempt++) {
    await expect(page.getByRole('textbox')).toHaveValue('');
    await expect(counter).toHaveText(`Đúng ${attempt - 1}/20 lần`);
    await page.getByRole('textbox').fill('air conditioner');
    await press(page, 'Kiểm tra');
    await expect(counter).toHaveText(`Đúng ${attempt}/20 lần`);
    if (attempt === 19) {
      await page.reload();
      await expect(counter).toHaveText('Đúng 19/20 lần');
      await expect(page.getByRole('textbox')).toHaveCount(0);
    }
    await expect(page.locator('.answer .correct')).toContainText(attempt < 20 ? 'Đã học' : 'Đã nhớ');
    await press(page, 'Tiếp theo');
    if (attempt < 20) await press(page, 'Học lại lượt này');
  }
  await expect(page.locator('.totals b')).toHaveText(['0', '1', '0']);
  await press(page, 'Về trang chủ', 'link');
  await page.reload();
  await expect(page.locator('.goal-row')).toContainText('1 / 1 thẻ');
  await expect(page.locator('.deck-tile').first()).toContainText(`1/${applianceCardCount}`);
  await press(page, 'Mở bộ Thiết bị gia dụng', 'link');
  await page.getByRole('combobox', { name: 'Lọc theo trạng thái' }).selectOption('known');
  await expect(page.locator('.word-list strong')).toHaveText(['air conditioner']);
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
  await expect(page.locator('.missing-photo')).toHaveText('Không tải được ảnh');
  await press(page, 'Lật thẻ');
  await expect(page.locator('.answer h3')).toBeVisible();
  await press(page, 'Tiếp theo');
  await expect(page.locator('.study-progress')).toHaveText('Thẻ 2/20');
  await page.locator('header select').selectOption('en');
  await expect(page.getByRole('alert')).toContainText('Unable to save');
  await page.getByRole('textbox').fill('antenna');
  await press(page, 'Check');
  await expect(page.locator('.correct-count')).toHaveText('1/20 correct');
});

test('complete a session by keyboard only', async ({ page }) => {
  desktopOnly();
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/');
  await expect(button('Cài đặt')).toBeVisible();
  await button('Cài đặt').focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  // Open the goal form from the settings button labelled with the current goal.
  const goalButton = dialog.getByRole('button', { name: /Mục tiêu hôm nay/ });
  await goalButton.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('spinbutton')).toBeFocused();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('2');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // Tab from the header down to the study start button.
  for (let index = 0; index < 30 && !await button('Bắt đầu học').evaluate(el => el === document.activeElement); index++) {
    await page.keyboard.press('Tab');
  }
  await expect(button('Bắt đầu học')).toBeFocused();
  await page.keyboard.press('Enter');
  for (const answer of ['air conditioner', 'antenna']) {
    await expect(page.getByRole('textbox')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(button('Gợi ý bằng phiên âm')).toBeFocused();
    await page.keyboard.press('Space');
    await expect(page.locator('.ipa')).toBeVisible();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.type(answer);
    await page.keyboard.press('Enter');
    await expect(button('Tiếp theo')).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.results')).toContainText('Bạn trả lời đúng 2/2');
});
