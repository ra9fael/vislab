import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';

const entry = './notes/beam-loss-monitoring/';
const source = join(process.cwd(), 'public/notes/beam-loss-monitoring/index.html');

test('发布源不携带原始图片、内部实现标识或外部资源', () => {
  const html = readFileSync(source, 'utf8');
  expect(html).not.toMatch(/学号|汇报人|\.vhd|ilk_clear|wr_ns|data-fallback|data:image\//);
  expect(html).not.toMatch(/40\s*套|400\+|6\.39|28\.8|1397\.2|SSH|SC18IM704|AD9266/);
  expect(html).not.toMatch(/https?:\/\/|<script[^>]+src=|<link\b/);
  expect(html).toContain('教学示意');
});

test('14 页无资源错误，目录与备注可用', async ({ page }) => {
  const errors: string[] = [];
  const external: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  page.on('request', (request) => {
    if (new URL(request.url()).hostname !== 'localhost') external.push(request.url());
  });
  await page.goto(entry);
  await expect(page.locator('.slide')).toHaveCount(14);
  for (let index = 1; index <= 14; index += 1) {
    await expect(page.locator('.slide.active')).toBeVisible();
    await expect(page.locator('#pageNum')).toHaveText(`${index} / 14`);
    expect(await page.locator('.slide.active').innerText()).not.toMatch(/学号|实测|验收/);
    if (index < 14) await page.locator('#nextBtn').click();
  }
  await expect(page.locator('#nextBtn')).toBeDisabled();
  await page.locator('#gridBtn').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.thumb-btn')).toHaveCount(14);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('#gridBtn')).toBeFocused();
  await page.locator('#gridBtn').click();
  await page.locator('.thumb-btn').nth(7).click();
  await expect(page.locator('#pageNum')).toHaveText('8 / 14');
  await page.locator('#notesBtn').click();
  await expect(page.locator('#notesPanel')).toBeVisible();
  await expect(page.locator('#notesText')).toContainText('教学合成');
  await page.locator('#notesBtn').click();
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('深链接、键盘与站内相对导航', async ({ page }, testInfo) => {
  await page.goto(`${entry}#slide-5`);
  await expect(page.locator('#pageNum')).toHaveText('5 / 14');
  const companion = page.locator('.slide.active .companion-link');
  await expect(companion).toHaveAttribute('href', '../../demos/hiaf-beam-loss/index.html');
  const target = await companion.evaluate((link: HTMLAnchorElement) => link.href);
  expect((await page.request.get(target)).ok()).toBe(true);
  if (testInfo.project.name !== 'mobile') {
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#pageNum')).toHaveText('6 / 14');
    await page.keyboard.press('Home');
    await expect(page.locator('#prevBtn')).toBeDisabled();
    await page.keyboard.press('End');
    await expect(page.locator('#nextBtn')).toBeDisabled();
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
  const stage = await page.locator('.slide-frame').boundingBox();
  const controls = await page.locator('.control-bar').boundingBox();
  expect(stage).not.toBeNull();
  expect(controls).not.toBeNull();
  expect(stage!.y + stage!.height).toBeLessThanOrEqual(controls!.y);
  await page.locator('#homeLink').click();
  await expect(page).toHaveTitle(/Vis Lab/);
  await expect(page.locator('#notes .card')).not.toHaveCount(0);
});

test('单文件全部页面离线零请求', async ({ page }) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith('file:')) requests.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(
    pathToFileURL(join(process.cwd(), 'dist/single/notes/beam-loss-monitoring/index.html')).href,
  );
  await expect(page.locator('script[data-vislab-vercount]')).toHaveCount(0);
  await expect(page.locator('#homeLink')).toBeHidden();
  await expect(page.locator('#offlineLabel')).toBeVisible();
  for (let index = 1; index <= 14; index += 1) {
    await expect(page.locator('#pageNum')).toHaveText(`${index} / 14`);
    const diagrams = page.locator('.slide.active svg');
    if (await diagrams.count()) await expect(diagrams.first()).toBeVisible();
    if (index < 14) await page.locator('#nextBtn').click();
  }
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});
