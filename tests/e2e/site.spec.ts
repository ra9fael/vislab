import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * 跑在子路径 /vislab/ 下 —— 这就是 GitHub Pages 项目站点的真实形态。
 * 任何写成根路径的资源引用都会在这里变成 404，被下面的断言抓住。
 */

const ENTRIES = [
  { path: './demos/argus-waveform-zoom/', title: /Argus/ },
  { path: './demos/html-slides-101/', title: /PPT/ },
  { path: './tutorials/github-pages-deploy/', title: /GitHub Pages/ },
  { path: './tutorials/winget-pkgs-contribute/', title: /winget/ },
  { path: './tutorials/adding-a-tutorial/', title: /如何开发并发布一篇教程/ },
];

/**
 * 首页数量从生成的 demos.json 推导。
 * 以前这里写死 2/2/4，每加一条内容测试就红一次 —— 那不该是测试要守的东西。
 *
 * surface=index 的条目只出现在索引里，不算进卡片数；hidden 的条目根本不在 demos.json 里。
 */
const { items: INDEX_ITEMS } = JSON.parse(
  readFileSync(join(process.cwd(), 'public/demos.json'), 'utf8'),
) as { items: Array<{ kind: 'demo' | 'tutorial'; surface: 'card' | 'index' }> };
const CARD_ITEMS = INDEX_ITEMS.filter((item) => item.surface === 'card');
const DEMO_COUNT = CARD_ITEMS.filter((item) => item.kind === 'demo').length;
const TUTORIAL_COUNT = CARD_ITEMS.filter((item) => item.kind === 'tutorial').length;
const TOTAL_COUNT = CARD_ITEMS.length;
const INDEX_TOTAL = INDEX_ITEMS.length;

/** 收集失败请求与控制台错误，供各用例断言 */
function watch(page: Page) {
  const failures: string[] = [];
  const errors: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return { failures, errors };
}

test.describe('首页', () => {
  test('渲染全部条目，且没有 404 或控制台报错', async ({ page }) => {
    const { failures, errors } = watch(page);
    await page.goto('./');

    await expect(page).toHaveTitle(/Vis Lab/);
    await expect(page.locator('#demos .card')).toHaveCount(DEMO_COUNT);
    await expect(page.locator('#tutorials .card')).toHaveCount(TUTORIAL_COUNT);
    await expect(page.locator('.card').first()).toBeVisible();

    expect(failures, '有资源加载失败').toEqual([]);
    expect(errors, '有控制台错误').toEqual([]);
  });

  test('索引列出全部非 hidden 条目', async ({ page }) => {
    await page.goto('./');

    await expect(page.locator('#index .index-row')).toHaveCount(INDEX_TOTAL);
    await expect(page.locator('#index .index-row').first()).toBeVisible();
    // 索引与卡片指向同一个目录 URL
    const href = await page.locator('#index .index-link').first().getAttribute('href');
    expect(href).toMatch(/^\.\/(demos|tutorials)\/[a-z0-9-]+\/$/);
  });

  test('搜索写进 URL，刷新后筛选状态保留', async ({ page }) => {
    await page.goto('./');
    await page.getByLabel('搜索条目').fill('winget');

    await expect(page).toHaveURL(/[?&]q=winget/);
    await expect(page.locator('#demos .card')).toHaveCount(0);
    await expect(page.locator('#tutorials .card')).toHaveCount(1);
    await expect(page.locator('#index .index-row')).toHaveCount(1);

    // 这是旧版没有的能力：链接可分享、刷新不丢
    await page.reload();
    await expect(page.getByLabel('搜索条目')).toHaveValue('winget');
    await expect(page.locator('#tutorials .card')).toHaveCount(1);
  });

  test('标签筛选与清除', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Canvas', exact: true }).click();

    await expect(page).toHaveURL(/[?&]tag=Canvas/);
    await expect(page.locator('.card')).toHaveCount(1);
    await expect(page.locator('.card').first()).toContainText('Argus');

    await page.getByRole('button', { name: '全部', exact: true }).click();
    await expect(page.locator('.card')).toHaveCount(TOTAL_COUNT);
  });

  test('无严重可访问性问题', async ({ page }) => {
    // 卡片有入场动画，动画中间态的不透明度会让 axe 误判对比度；
    // 用 reduced-motion 让样式里那套「动画时长归零」的分支生效，测的是最终状态。
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.waitForFunction(() =>
      document.getAnimations().every((a) => a.playState !== 'running'),
    );

    const results = await new AxeBuilder({ page }).analyze();
    const critical = results.violations.filter(
      (violation) => violation.impact === 'critical' || violation.impact === 'serious',
    );
    expect(
      critical.map((violation) => `${violation.id}: ${violation.help}`),
      '存在 serious/critical 级别的可访问性问题',
    ).toEqual([]);
  });
});

test.describe('条目页', () => {
  for (const entry of ENTRIES) {
    test(`${entry.path} 可以打开且无报错`, async ({ page }) => {
      const { failures, errors } = watch(page);
      await page.goto(entry.path);

      await expect(page).toHaveTitle(entry.title);
      expect(failures, '有资源加载失败').toEqual([]);
      expect(errors, '有控制台错误').toEqual([]);
    });
  }

  test('教程页的目录锚点都能跳到对应标题', async ({ page }) => {
    await page.goto('./tutorials/github-pages-deploy/');

    const links = page.locator('.toc a');
    const count = await links.count();
    expect(count).toBeGreaterThan(0);

    for (let index = 0; index < count; index += 1) {
      const href = await links.nth(index).getAttribute('href');
      expect(href).toMatch(/^#s\d+$/);
      const target = page.locator(href as string);
      await expect(target).toHaveCount(1);
    }
  });

  test('代码块在构建期完成高亮（产物里没有高亮运行时）', async ({ page }) => {
    await page.goto('./tutorials/github-pages-deploy/');

    const code = page.locator('pre code').first();
    await expect(code).toBeVisible();
    // shiki 会给每行包 [data-line] 并注入颜色变量
    expect(await code.locator('[data-line]').count()).toBeGreaterThan(0);
  });
});
