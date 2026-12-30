import { expect, test } from '@playwright/test';
import { press } from './controls';
import { mockSpeechSynthesis, readPronunciationMock, removeSpeechSynthesis } from './speech-mock';

test('hear the word on the front without flipping or scoring', async ({ page }) => {
  await mockSpeechSynthesis(page, { engine: 'end', delayMs: 600 });
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  const audio = page.locator('.guess .audio');
  await expect(audio).toBeVisible();
  await audio.click();
  await expect(audio).toHaveAttribute('data-playing', 'true');
  // Still on the front: no answer, no result, the input is untouched.
  await expect(page.locator('.answer')).toHaveCount(0);
  await expect(page.getByRole('textbox')).toBeVisible();
  const state = await readPronunciationMock(page);
  expect(state.spoken).toEqual([{
    text: 'air conditioner', lang: 'en-US', voice: 'Samantha', rate: 0.9, realUtterance: true,
  }]);
  // When the engine reports the end, the button returns to its idle state.
  await expect(audio).toHaveAttribute('data-playing', 'false');
  await expect(audio).toHaveAccessibleName('Nghe phát âm “air conditioner”');
});

test('stop playback with a second press and keep the card', async ({ page }) => {
  await mockSpeechSynthesis(page, { engine: 'silent' });
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  const audio = page.locator('.guess .audio');
  await audio.click();
  await expect(audio).toHaveAttribute('data-playing', 'true');
  await audio.click();
  await expect(audio).toHaveAttribute('data-playing', 'false');
  const state = await readPronunciationMock(page);
  expect(state.spoken).toHaveLength(1);
  expect(state.cancels).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.answer')).toHaveCount(0);
  await expect(page.getByRole('textbox')).toBeVisible();
});

test('clear the playing state when the engine never reports the end', async ({ page }) => {
  await mockSpeechSynthesis(page, { engine: 'silent' });
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  const audio = page.locator('.guess .audio');
  await audio.click();
  await expect(audio).toHaveAttribute('data-playing', 'true');
  await expect(audio).toHaveAttribute('data-playing', 'false', { timeout: 12_000 });
});

test('hear the word in speak mode and keep it while switching language', async ({ page }) => {
  await mockSpeechSynthesis(page, { engine: 'end', delayMs: 400 });
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  await press(page, 'Nói');
  const audio = page.locator('.guess.speak .audio');
  await expect(audio).toBeVisible();
  await audio.click();
  await expect.poll(async () => (await readPronunciationMock(page)).spoken.length).toBe(1);
  await page.locator('header select').selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(audio).toHaveAccessibleName('Hear pronunciation of “air conditioner”');
  expect((await readPronunciationMock(page)).spoken).toHaveLength(1);
});

test('hide the audio button when speech is unavailable and keep studying', async ({ page }) => {
  await removeSpeechSynthesis(page);
  await page.goto('/');
  await press(page, 'Học bộ Thiết bị gia dụng');
  await expect(page.locator('.audio')).toHaveCount(0);
  await expect(page.getByRole('textbox')).toBeVisible();
  await press(page, 'Lật thẻ');
  await expect(page.locator('.answer h2')).toHaveText('air conditioner');
});
