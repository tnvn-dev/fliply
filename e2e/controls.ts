import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

function countTsvRows(file: string) {
  return readFileSync(`data/${file}`, 'utf8').split(/\r?\n/).filter(line => line.trim()).length - 1;
}

export const bundledDeckCount = countTsvRows('topics.tsv');
export const applianceCardCount = countTsvRows('01-appliances.tsv');

export async function press(page: Page, name: string, role: 'button' | 'link' = 'button') {
  const control = page.getByRole(role, { name, exact: true });
  if (test.info().project.use.hasTouch) await control.tap();
  else await control.click();
}

export async function checkLayout(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const issues = await page.evaluate(() => {
    const root = document.querySelector('dialog[open]') ?? document.documentElement;
    const errors: string[] = [];
    if (root.scrollWidth > root.clientWidth + 1) errors.push(`overflow: ${root.scrollWidth} > ${root.clientWidth}`);
    for (const item of root.querySelectorAll('button, a, select, textarea, input:not([hidden])')) {
      const rect = item.getBoundingClientRect();
      if (!item.getClientRects().length) continue;
      if (rect.width < 43.99 || rect.height < 43.99) errors.push(`small: ${item.outerHTML.slice(0, 100)}`);
      if (rect.right > window.innerWidth + 1 || rect.left < -1) errors.push(`outside: ${item.outerHTML.slice(0, 100)}`);
    }
    return errors;
  });
  expect(issues).toEqual([]);
}

export async function setGoal(page: Page, goal: number) {
  await press(page, 'Cài đặt');
  await page.getByRole('button', { name: /Mục tiêu hôm nay/ }).click();
  await page.getByRole('spinbutton').fill(String(goal));
  await press(page, 'Lưu');
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

export function desktopOnly() {
  test.skip(test.info().project.name !== 'desktop', 'Desktop keyboard');
}
