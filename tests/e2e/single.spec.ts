import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';

/**
 * 单文件产物的核心承诺：拷到没网的电脑上，双击就能用。
 * 所以这里用 file:// 打开，并断言「一次额外的网络请求都没有」。
 */

const ROOT = process.cwd();
const SINGLE_DIR = join(ROOT, 'dist', 'single');

function findSingleFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...findSingleFiles(full));
    else if (entry.name === 'index.html') out.push(full);
  }
  return out;
}

const files = findSingleFiles(SINGLE_DIR);

test.describe('单文件产物（file:// 打开）', () => {
  test('至少产出了一份单文件', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const file of files) {
    const rel = relative(SINGLE_DIR, file).replace(/\\/g, '/');

    test(`${rel} 完全自包含`, async ({ page }) => {
      const requests: string[] = [];
      const errors: string[] = [];

      page.on('request', (request) => {
        if (!request.url().startsWith('file://')) requests.push(request.url());
      });
      page.on('pageerror', (error) => errors.push(String(error)));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });

      await page.goto(pathToFileURL(file).href);
      await page.waitForLoadState('load');

      expect(requests, '单文件版产生了外部网络请求').toEqual([]);
      expect(errors, '有控制台错误').toEqual([]);

      // 页面真的渲染出了内容，而不是空白
      const bodyText = await page.locator('body').innerText();
      expect(bodyText.trim().length).toBeGreaterThan(50);

      if (rel === 'demos/hiaf-beam-loss/index.html') {
        await page.evaluate(() => document.fonts.ready);
        const fonts = await page.evaluate(() =>
          [...document.fonts].map(({ family, status }) => ({ family, status })),
        );
        expect(fonts).toEqual([
          { family: 'Noto Sans CJK SC', status: 'loaded' },
          { family: 'Noto Sans CJK SC', status: 'loaded' },
        ]);
        await expect(page.locator('#homeLink')).toBeHidden();
        await expect(page.locator('#offlineLabel')).toBeVisible();
        expect(requests, '字体加载产生外部请求').toEqual([]);
      }
    });
  }
});
