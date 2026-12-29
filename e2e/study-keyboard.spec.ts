import { expect, test, type Page } from '@playwright/test';
import { checkLayout, press } from './controls';

// Mobile browsers can shrink and pan the visual viewport without resizing the document.
async function setVisualViewport(page: Page, heightPx: number, offsetTopPx = 0) {
  await page.evaluate(({ heightPx, offsetTopPx }) => {
    const viewport = window.visualViewport!;
    const hasResized = viewport.height !== heightPx;
    const hasScrolled = viewport.offsetTop !== offsetTopPx;
    Object.defineProperties(viewport, {
      height: { configurable: true, value: heightPx },
      offsetTop: { configurable: true, value: offsetTopPx },
    });
    if (hasResized) viewport.dispatchEvent(new Event('resize'));
    if (hasScrolled) viewport.dispatchEvent(new Event('scroll'));
  }, { heightPx, offsetTopPx });
}

async function expectStudyInView(page: Page) {
  await checkLayout(page);
  const items = page.locator('.visual img, .guess input, .guess button:visible, .guess .ipa, #answer-error, .study-actions button');
  await expect(page.locator('.visual img')).toHaveCSS('object-fit', 'contain');
  await expect(page.locator('.study-actions button')).toHaveCount(2);
  // Playwright's toBeInViewport includes the area behind the simulated keyboard.
  await expect.poll(() => items.evaluateAll(elements => {
    const { offsetTop, height, width } = window.visualViewport!;
    return elements.filter(element => {
      const rect = element.getBoundingClientRect();
      return !rect.width || !rect.height || getComputedStyle(element).visibility !== 'visible'
        || rect.top < offsetTop - 1 || rect.bottom > offsetTop + height + 1
        || rect.left < -1 || rect.right > width + 1;
    }).map(element => element.outerHTML.slice(0, 100));
  })).toEqual([]);
}

// These cases require touch input and a soft keyboard. The desktop profile tests physical keys in study.spec.ts.
test.skip(({ hasTouch }) => !hasTouch, 'Requires a touchscreen with an on-screen keyboard');

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 820 });
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  await page.locator('.visual img').evaluate(node => (node as HTMLImageElement).decode());
});

test('the photo, typed guess and actions stay visible as the phone keyboard opens, pans and closes', async ({ page }) => {
  const photo = page.locator('.visual img');
  const input = page.locator('.guess input');
  const imageUrl = await photo.getAttribute('src');
  const photoHeight = () => photo.evaluate(node => node.getBoundingClientRect().height);
  await expectStudyInView(page);
  expect((await photo.boundingBox())!.width).toBeGreaterThan(380);
  expect((await input.boundingBox())!.y).toBeLessThan((await photo.boundingBox())!.y);
  await input.tap();
  await setVisualViewport(page, 400);
  await page.keyboard.type('fan');
  await expectStudyInView(page);
  expect(await photoHeight()).toBeGreaterThan(250);
  await setVisualViewport(page, 400, 64);
  await expectStudyInView(page);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Chưa đúng');
  await expect(input).toHaveValue('fan');
  await expectStudyInView(page);
  const compactHeightPx = await photoHeight();
  await press(page, 'Ẩn bàn phím');
  await expect(input).not.toBeFocused();
  await setVisualViewport(page, 820);
  await expectStudyInView(page);
  await expect(input).toHaveValue('fan');
  await expect(photo).toHaveAttribute('src', imageUrl!);
  await expect.poll(photoHeight).toBeGreaterThan(compactHeightPx);
});

test('rotating with an IPA hint and a wrong guess keeps the entire picture and actions visible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const input = page.getByRole('textbox');
  await input.tap();
  await setVisualViewport(page, 273, 25);
  await input.fill('fan');
  await press(page, 'Gợi ý bằng phiên âm');
  await press(page, 'Kiểm tra');
  await expect(input).toBeFocused();
  await expect(page.getByRole('alert')).toContainText('Chưa đúng');
  await expect(page.locator('.guess .ipa')).toBeVisible();
  await expectStudyInView(page);
  await page.setViewportSize({ width: 568, height: 320 });
  await setVisualViewport(page, 145, 20);
  await expectStudyInView(page);
  await expect(input).toHaveValue('fan');
  await expect(page.locator('.guess .ipa')).toBeVisible();
  await press(page, 'Lật thẻ');
  await setVisualViewport(page, 320);
  await expect(page.locator('.answer h2')).toHaveText('air conditioner');
  await expect(page.locator('.visual img')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Tiếp theo' })).toBeInViewport({ ratio: 1 });
});

test('a browser resizing the entire window restores the full card even when the input stays focused', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator('header select').selectOption('en');
  const input = page.getByRole('textbox');
  await input.tap();
  await input.fill('air conditioner');
  await page.setViewportSize({ width: 320, height: 290 });
  await expectStudyInView(page);
  await expect(page.getByRole('button', { name: 'Hide keyboard' })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(page.locator('header')).toBeVisible();
  await expectStudyInView(page);
  await expect(input).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.correct-count')).toHaveText('1/20 correct');
});
