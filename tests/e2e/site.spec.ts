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
  { path: './demos/mini-claude-code/', title: /Mini Claude Code/ },
  { path: './demos/mini-claude-code-slides/', title: /10 分钟讲清 AI Agent 原理/ },
  // renderer=static：原样提供的单文件 HTML，不经过 React 打包
  { path: './demos/warp-colored-tabs/', title: /彩色标签页/ },
  { path: './demos/hiaf-beam-loss/', title: /HIAF 束流损失与探测机制/ },
  { path: './tutorials/github-pages-deploy/', title: /GitHub Pages/ },
  { path: './tutorials/git-principles/', title: /Git/ },
  { path: './tutorials/tailscale-notes/', title: /Tailscale/ },
  { path: './notes/token-to-cache-billing/', title: /Token/ },
  { path: './notes/workbuddy-remote-task-freeze/', title: /WorkBuddy/ },
  { path: './notes/autoparam-driver/', title: /autoparamDriver/ },
  { path: './notes/epics-scan-modes/', title: /EPICS/ },
  { path: './notes/beam-loss-monitoring/', title: /束流损失监测/ },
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
) as { items: Array<{ kind: 'demo' | 'tutorial' | 'note'; surface: 'card' | 'index' }> };
const CARD_ITEMS = INDEX_ITEMS.filter((item) => item.surface === 'card');
const DEMO_COUNT = CARD_ITEMS.filter((item) => item.kind === 'demo').length;
const TUTORIAL_COUNT = CARD_ITEMS.filter((item) => item.kind === 'tutorial').length;
const NOTE_COUNT = CARD_ITEMS.filter((item) => item.kind === 'note').length;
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
  test('显示累计访客数，且本地预览不联系统计服务', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).hostname === 'events.vercount.one') requests.push(request.url());
    });

    await page.goto('./');

    await expect(page.getByText('累计访客')).toBeVisible();
    await expect(page.locator('#vercount_value_site_uv')).toHaveText('—');
    await expect(page.locator('script[data-vislab-vercount]')).toHaveCount(1);
    expect(requests).toEqual([]);
  });

  test('部署产物仅声明 Vercount 允许列表中的统计入口', () => {
    const html = readFileSync(join(process.cwd(), 'dist/index.html'), 'utf8');
    expect(html).toContain(
      '<script type="application/json" data-vislab-vercount data-src="https://events.vercount.one/js"></script>',
    );
    expect(html).toContain("location.hostname !== 'ra9fael.github.io'");
    expect(html).toContain("location.pathname.startsWith('/vislab/')");
  });

  test('渲染全部条目，且没有 404 或控制台报错', async ({ page }) => {
    const { failures, errors } = watch(page);
    await page.goto('./');

    await expect(page).toHaveTitle(/Vis Lab/);
    await expect(page.locator('#demos .card')).toHaveCount(DEMO_COUNT);
    await expect(page.locator('#tutorials .card')).toHaveCount(TUTORIAL_COUNT);
    await expect(page.locator('#notes .card')).toHaveCount(NOTE_COUNT);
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
    expect(href).toMatch(/^\.\/(demos|tutorials|notes)\/[a-z0-9-]+\/$/);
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

test.describe('Mini Claude Code 实验台', () => {
  test('Mock 剧本能跑起来：上下文解析 @AGENTS.md，工具调用写进轨迹', async ({ page }) => {
    const { failures, errors } = watch(page);
    await page.goto('./demos/mini-claude-code/');

    // CLAUDE.md 里的 @AGENTS.md 必须被真实解析成上下文内容。
    // 这条同时守住一个坑：.md?raw 若被 MDX 插件接管，会变成 React 组件而不是字符串。
    await expect(page.getByText('CLAUDE.md → @AGENTS.md').first()).toBeVisible();

    await page.getByRole('button', { name: /运行演示/ }).click();

    // 单步模式：交替点「执行下一步」和「允许」，让 Mock 剧本跑到改完代码
    for (let step = 0; step < 8; step += 1) {
      const advance = page.getByRole('button', { name: '执行下一步' });
      if (await advance.count()) {
        await advance.click();
        await page.waitForTimeout(150);
        continue;
      }
      const allow = page.getByRole('button', { name: /允许/ });
      if (await allow.count()) {
        await allow.click();
        await page.waitForTimeout(150);
        continue;
      }
      break;
    }

    await expect(page.locator('text=内部执行轨迹').first()).toBeAttached();
    // 轨迹里出现过工具返回，说明 Agent 循环真的转起来了
    await expect(page.getByText(/工具返回 \(Observe\)/).first()).toBeAttached();

    expect(failures, '有资源加载失败').toEqual([]);
    expect(errors, '有控制台错误').toEqual([]);
  });

  test('「原理 PPT」与幻灯片里的实验台互相可达', async ({ page }) => {
    const failures: string[] = [];
    page.on('response', (response) => {
      if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
    });

    await page.goto('./demos/mini-claude-code/');
    const link = page.getByRole('link', { name: /原理 PPT/ });
    await expect(link).toHaveAttribute('href', '../mini-claude-code-slides/index.html');

    await page.goto('./demos/mini-claude-code-slides/');
    for (let index = 0; index < 4; index += 1) await page.keyboard.press('ArrowRight');
    const iframe = page.locator('iframe[title="Mini Claude Code Live Demo"]');
    await expect(iframe).toBeVisible();
    await expect(iframe).toHaveAttribute('src', '../mini-claude-code/index.html');
    await expect(page.frameLocator('iframe').getByText('Mini Claude Code').first()).toBeVisible();

    expect(failures, '互链有 404').toEqual([]);
  });
});

test.describe('条目页', () => {
  for (const entry of ENTRIES) {
    test(`${entry.path} 可以打开且无报错`, async ({ page }) => {
      const { failures, errors } = watch(page);
      await page.goto(entry.path);

      await expect(page).toHaveTitle(entry.title);
      await expect(page.locator('script[data-vislab-vercount]')).toHaveCount(1);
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
