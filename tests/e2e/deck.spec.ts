import { expect, test } from '@playwright/test';

/**
 * 两个 deck 共用一个引擎，所以这里测的是「引擎行为」，两个页面各跑一遍。
 * 断言都是用户能感知的东西：页数、翻页、目录、目录墙、语言切换、URL 深链。
 */

const DECKS = [
  { path: './demos/html-slides-101/', title: /PPT/, total: 6, toc: false, bilingual: false },
  {
    path: './tutorials/winget-pkgs-contribute/',
    title: /winget/,
    total: 33,
    toc: true,
    bilingual: true,
  },
];

for (const deck of DECKS) {
  test.describe(`deck: ${deck.path}`, () => {
    /** 等第一页渲染完再操作，避免 bundle 还没执行完就按键 */
    async function ready(page: import('@playwright/test').Page) {
      await page.goto(deck.path);
      await expect(page.locator('.deck-pg')).toHaveText(`1 / ${deck.total}`);
    }

    test('首屏渲染第一页，页码正确', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(String(error)));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });

      await ready(page);
      await expect(page).toHaveTitle(deck.title);
      // 只挂载当前页，不是 33 个隐藏节点
      await expect(page.locator('.deck-slide')).toHaveCount(1);
      expect(errors, '有控制台错误').toEqual([]);
    });

    test('键盘翻页、首末页跳转、hash 深链', async ({ page }) => {
      await ready(page);

      await page.keyboard.press('ArrowRight');
      await expect(page.locator('.deck-pg')).toHaveText(`2 / ${deck.total}`);

      await page.keyboard.press('End');
      await expect(page.locator('.deck-pg')).toHaveText(`${deck.total} / ${deck.total}`);

      await page.keyboard.press('Home');
      await expect(page.locator('.deck-pg')).toHaveText(`1 / ${deck.total}`);
      await expect(page).toHaveURL(/#1$/);

      // 深链：直接改 hash 应该跳到对应页
      await page.goto(`${deck.path}#5`);
      await expect(page.locator('.deck-pg')).toHaveText(`5 / ${deck.total}`);
    });

    if (deck.toc) {
      test('目录抽屉列出全部页面并可跳转', async ({ page }) => {
        await ready(page);
        await page.keyboard.press('t');

        const items = page.locator('.deck-toc-item');
        await expect(items).toHaveCount(deck.total);

        await items.nth(4).click();
        await expect(page.locator('.deck-pg')).toHaveText(`5 / ${deck.total}`);
        await expect(page.locator('.deck-toc')).toHaveCount(0);
      });
    }

    test('目录墙（概览）列出全部页面', async ({ page }) => {
      await ready(page);
      await page.keyboard.press('g');
      await expect(page.locator('.deck-wall-card')).toHaveCount(deck.total);
      await page.keyboard.press('Escape');
      await expect(page.locator('.deck-wall-card')).toHaveCount(0);
    });

    if (deck.bilingual) {
      test('语言切换会换掉正文与目录文案', async ({ page }) => {
        await ready(page);
        await expect(page.locator('.deck-title')).toContainText('如何向');

        await page.keyboard.press('l');
        await expect(page.locator('.deck-title')).toContainText('Contributing');
        await expect(page.locator('html')).toHaveAttribute('lang', 'en');

        // 目录也要跟着换语言
        await page.keyboard.press('t');
        await expect(page.locator('.deck-toc-item').first()).toContainText(/Contributing/);
        await page.keyboard.press('Escape');

        // 切回中文
        await page.keyboard.press('l');
        await expect(page.locator('.deck-title')).toContainText('如何向');
      });
    }

    if (deck.bilingual) {
      test('代码块在构建期完成高亮', async ({ page }) => {
        await page.goto(`${deck.path}#5`);
        await expect(page.locator('.deck-pg')).toHaveText(`5 / ${deck.total}`);

        const code = page.locator('pre code').first();
        await expect(code).toBeVisible();
        // 构建期已上色：token 是带内联 color 的 span，产物里没有高亮运行时
        expect(await code.locator('span[style*="color"]').count()).toBeGreaterThan(0);
      });
    }
  });
}
