import { expect, test, type Page } from '@playwright/test';

/**
 * Argus 波形缩放：按 NOTES.md 的行为清单逐条验收。
 *
 * 断言都走用户可见的状态栏 / 按钮，不碰内部状态，保证以后换实现也能测。
 */

const PAGE = './demos/argus-waveform-zoom/';

let consoleErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  consoleErrors = [];
  page.on('pageerror', (error) => consoleErrors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
});

test.afterEach(() => {
  expect(consoleErrors, '有控制台错误').toEqual([]);
});

const stat = (page: Page, index: number) => page.locator('.statusbar .stat').nth(index);
const viewText = (page: Page) => stat(page, 0).innerText();
const cursorText = (page: Page) => stat(page, 4).innerText();
const depthText = (page: Page) => stat(page, 5).innerText();

async function depth(page: Page): Promise<number> {
  return Number(/缩放层级\s*(\d+)/.exec(await depthText(page))?.[1] ?? 0);
}

async function open(page: Page) {
  await page.goto(PAGE);
  await expect(page.locator('.argus-canvas')).toBeVisible();
  await expect.poll(() => viewText(page)).toContain('跨度 1 小时');
}

test('首屏：5 个通道、1 小时视窗、预设高亮', async ({ page }) => {
  await open(page);
  await expect(page).toHaveTitle(/Argus/);
  await expect(page.locator('.metrics .metric')).toHaveCount(5);
  await expect(page.locator('.range-btn.active')).toHaveText('1 小时');
  await expect(page.locator('.ranges.is-custom')).toHaveCount(0);
});

test('滚轮以光标为锚点缩放，并记录 Zoom Stack', async ({ page }) => {
  await open(page);
  const box = (await page.locator('.argus-canvas').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.62, box.y + 220);
  for (let i = 0; i < 5; i++) {
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(60);
  }
  await expect.poll(() => viewText(page)).not.toContain('跨度 1 小时');
  await expect.poll(() => depth(page)).toBeGreaterThan(0);
  // 缩放后预设按钮进入「自定义」状态
  await expect(page.locator('.ranges.is-custom')).toHaveCount(1);
});

test('上方平移条整条可拖，步进按钮按视窗跨度移动', async ({ page }) => {
  await open(page);
  const box = (await page.locator('.argus-canvas').boundingBox())!;
  const before = await viewText(page);

  const barY = box.y + 18;
  await page.mouse.move(box.x + box.width * 0.5, barY);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5 + 150, barY, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => viewText(page)).not.toBe(before);

  // 左端 « 步进：一次约 0.8 个视窗
  const stepped = await viewText(page);
  await page.mouse.click(box.x + 18, barY);
  await expect.poll(() => viewText(page)).not.toBe(stepped);
});

test('总览条：窄视窗下点击 = 以该点为中心跳转', async ({ page }) => {
  await open(page);
  const box = (await page.locator('.argus-canvas').boundingBox())!;
  const before = await viewText(page);

  // 1 小时视窗在 7 天总览上只有几像素，命中区应降级为「定位跳转」
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.93);
  await expect.poll(() => viewText(page)).not.toBe(before);
  await expect.poll(() => viewText(page)).toContain('跨度 1 小时');
});

test('Shift + 拖拽框选放大', async ({ page }) => {
  await open(page);
  const box = (await page.locator('.argus-canvas').boundingBox())!;
  const y = box.y + 260;

  await page.keyboard.down('Shift');
  await page.mouse.move(box.x + box.width * 0.35, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.55, y, { steps: 10 });
  await page.mouse.up();
  await page.keyboard.up('Shift');

  await expect.poll(() => viewText(page)).not.toContain('跨度 1 小时');
});

test('单击 / 右键放置游标 A、B 并显示 Δt，Esc 清除', async ({ page }) => {
  await open(page);
  const box = (await page.locator('.argus-canvas').boundingBox())!;
  const y = box.y + 280;

  await page.mouse.click(box.x + box.width * 0.4, y);
  await expect.poll(() => cursorText(page)).not.toContain('Δ');

  await page.mouse.click(box.x + box.width * 0.6, y, { button: 'right' });
  await expect.poll(() => cursorText(page)).toContain('Δ');

  await page.keyboard.press('Escape');
  await expect.poll(() => cursorText(page)).not.toContain('Δ');
});

test('Backspace 逐级退回上一级视图', async ({ page }) => {
  await open(page);
  const box = (await page.locator('.argus-canvas').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + 220);
  for (let i = 0; i < 4; i++) {
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(60);
  }
  await expect.poll(() => depth(page)).toBeGreaterThan(0);
  const before = await depth(page);

  await page.keyboard.press('Backspace');
  await expect.poll(() => depth(page)).toBeLessThan(before);
});

test('预设跨度、锁定、复位与全览', async ({ page }) => {
  await open(page);

  await page.getByRole('button', { name: '7 天' }).click();
  await expect.poll(() => viewText(page)).toContain('跨度 7 天');
  // 跨度 ≥ 1 天时带日期，不能显示成两个相同的「22:20」
  await expect
    .poll(() => viewText(page))
    .toMatch(/\d{2}-\d{2} \d{2}:\d{2} → \d{2}-\d{2} \d{2}:\d{2}/);

  await page.getByRole('button', { name: '1 小时' }).click();
  await expect.poll(() => viewText(page)).toContain('跨度 1 小时');

  // 锁定后滚轮无效
  const lock = page.locator('.titlebar .icon-btn[aria-pressed]');
  await lock.click();
  await expect(lock).toHaveAttribute('aria-pressed', 'true');
  const lockedView = await viewText(page);
  const box = (await page.locator('.argus-canvas').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + 220);
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(300);
  expect(await viewText(page)).toBe(lockedView);
  await lock.click();

  // 键盘：0 复位、F 全览
  await page.getByRole('button', { name: '7 天' }).click();
  await page.keyboard.press('0');
  await expect.poll(() => viewText(page)).toContain('跨度 1 小时');
  await page.keyboard.press('f');
  await expect.poll(() => viewText(page)).toContain('跨度 7 天');
});

test('键盘 +/- 缩放与 ←/→ 平移', async ({ page }) => {
  await open(page);
  await page.keyboard.press('Equal');
  await expect.poll(() => viewText(page)).not.toContain('跨度 1 小时');
  await page.keyboard.press('Minus');
  await page.getByRole('button', { name: '1 小时' }).click();

  const before = await viewText(page);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => viewText(page)).not.toBe(before);
});

test('重新采集、折叠/展开、最大化', async ({ page }) => {
  await open(page);

  await page.getByRole('button', { name: '运行新任务' }).click();
  await expect(page.locator('[data-sonner-toast]')).toContainText('已重新采集');

  const fold = page.locator('.titlebar .icon-btn[title="折叠 / 展开"]');
  await fold.click();
  await expect(page.locator('.folded')).toContainText('监控面板已折叠');
  await expect(page.locator('.body')).toBeHidden();
  await fold.click();
  await expect(page.locator('.argus-canvas')).toBeVisible();
  expect((await page.locator('.argus-canvas').boundingBox())!.height).toBeGreaterThan(500);

  const maximize = page.locator('.titlebar .icon-btn[title="最大化 / 还原"]');
  await maximize.click();
  await expect(page.locator('.window')).toHaveClass(/maximized/);
  await maximize.click();
  await expect(page.locator('.window')).not.toHaveClass(/maximized/);
});
