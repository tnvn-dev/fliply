import { expect, test } from '@playwright/test';
import { checkLayout, press } from './controls';
import { mockSpeechRecognition, readSpeechMock, removeSpeechRecognition } from './speech-mock';

test('pick speak mode once, answer by voice and keep it after reload', async ({ page }) => {
  await mockSpeechRecognition(page, [{ transcript: 'air conditioner.' }]);
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  // The mode picker shows once at the start of a session.
  await expect(page.locator('.mode-picker')).toBeVisible();
  await press(page, 'Nói');
  await expect(page.locator('.mode-picker')).toHaveCount(0);
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Kiểm tra' })).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 568 });
  await checkLayout(page);
  await page.setViewportSize({ width: 568, height: 320 });
  await checkLayout(page);
  await press(page, 'Mic');
  await expect(page.locator('.answer .correct')).toContainText('Đã học');
  await press(page, 'Tiếp theo');
  // The next card stays in speak mode; there is no way back to typing mid-session.
  await expect(page.getByRole('button', { name: 'Mic' })).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(page.locator('.mode-picker')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Mic' })).toBeVisible();
});

test('retry a wrong spoken answer', async ({ page }) => {
  await mockSpeechRecognition(page, [{ transcript: 'fan' }, { transcript: 'air conditioner' }]);
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  await press(page, 'Nói');
  await press(page, 'Mic');
  await expect(page.getByRole('alert')).toContainText('Chưa đúng');
  await expect(page.locator('.speak-status')).toContainText('fan');
  await expect(page.locator('.answer')).toHaveCount(0);
  await press(page, 'Mic');
  await expect(page.locator('.answer .correct')).toBeVisible();
});

test('use on-device speech when the language pack is ready', async ({ page }) => {
  await mockSpeechRecognition(page, [{ transcript: 'air conditioner' }], { localAvailability: 'available' });
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  await press(page, 'Nói');
  await press(page, 'Mic');
  await expect(page.locator('.answer .correct')).toBeVisible();
  const mockState = await readSpeechMock(page);
  expect(mockState.lastOptions?.processLocally).toBe(true);
  expect(mockState.availableCalls).toBe(1);
  expect(mockState.installCalls).toBe(0);
});

test('fall back to on-device speech after a network error', async ({ page }) => {
  await mockSpeechRecognition(page, [{ error: 'network' }, { transcript: 'air conditioner' }], {
    localAvailability: 'downloadable',
  });
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  await press(page, 'Nói');
  await press(page, 'Mic');
  await expect(page.getByRole('alert')).toContainText('Nhấn micrô lần nữa');
  let mockState = await readSpeechMock(page);
  expect(mockState.lastOptions?.processLocally).toBe(false);
  expect(mockState.installCalls).toBe(0);
  await press(page, 'Mic');
  await expect(page.locator('.answer .correct')).toBeVisible();
  mockState = await readSpeechMock(page);
  expect(mockState.lastOptions?.processLocally).toBe(true);
  expect(mockState.installCalls).toBe(1);
});

test('report the network error again when the on-device pack cannot be installed', async ({ page }) => {
  await mockSpeechRecognition(page, [{ error: 'network' }, { error: 'network' }], {
    localAvailability: 'downloadable',
    installResult: false,
  });
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  await press(page, 'Nói');
  await press(page, 'Mic');
  await expect(page.getByRole('alert')).toContainText('Nhấn micrô lần nữa');
  await press(page, 'Mic');
  await expect(page.getByRole('alert')).toContainText('Kiểm tra mạng');
  const mockState = await readSpeechMock(page);
  expect(mockState.installCalls).toBe(1);
  expect(mockState.lastOptions?.processLocally).toBe(false);
});

test('explain unsupported browsers and keep the mic disabled', async ({ page }) => {
  await removeSpeechRecognition(page);
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  await press(page, 'Nói');
  await expect(page.getByRole('alert')).toContainText('chưa hỗ trợ');
  await expect(page.getByRole('button', { name: 'Mic' })).toBeDisabled();
  // There is no mid-session switch back to typing; leave and start a new session to type instead.
  await press(page, 'Tạm dừng', 'link');
  await press(page, 'Học bộ Thiết bị gia dụng');
  await press(page, 'Nhập');
  await expect(page.getByRole('textbox')).toBeVisible();
});

test('accept a spoken time abbreviation and localize the photograph credit', async ({ page }) => {
  await mockSpeechRecognition(page, [{ transcript: 'P.M.' }, { transcript: 'A M' }]);
  await page.goto('/');
  await press(page, 'Học bộ Thời gian');
  await press(page, 'Nói');
  await press(page, 'Mic');
  await expect(page.getByRole('alert')).toContainText('Chưa đúng');
  await press(page, 'Mic');
  await expect(page.locator('.answer h2')).toHaveText('a.m.');
  await press(page, 'Thông tin ảnh');
  const credit = page.locator('.attribution');
  const source = 'https://www.flickr.com/photos/mujitra/2856118184';
  await expect(credit).toContainText('MIKI Yoshihito');
  await expect(credit.getByRole('link', { name: 'Nguồn' })).toHaveAttribute('href', source);
  await expect(credit.getByRole('link', { name: 'CC BY 2.0' }))
    .toHaveAttribute('href', 'https://creativecommons.org/licenses/by/2.0/');
  await expect(credit).toContainText('Đã cắt khung và nén sang WebP.');
  await checkLayout(page);
  await page.locator('header select').selectOption('en');
  await expect(credit.getByRole('link', { name: 'Source' })).toHaveAttribute('href', source);
  await expect(credit).toContainText('Cropped and converted to WebP.');
  await checkLayout(page);
});
