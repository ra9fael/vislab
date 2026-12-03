import { expect, test, type Page } from '@playwright/test';

const DEMO = './demos/hiaf-beam-loss/';
let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(DEMO);
  await page.locator('#reset').click();
  await page.evaluate(() => document.fonts.ready);
});

test.afterEach(() => {
  expect(errors, '演示产生了浏览器错误').toEqual([]);
});

async function threshold(page: Page, value: number) {
  await page.locator('#threshold').evaluate((element, next) => {
    (element as HTMLInputElement).value = String(next);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
  await expect(page.locator('#thresholdValue')).toHaveText(`${value}%`);
}

test('Noto 字体覆盖控件、SVG 和 Canvas，导航可回到子路径首页', async ({ page }) => {
  const result = await page.evaluate(() => ({
    faces: [...document.fonts].map(({ family, weight, status }) => ({ family, weight, status })),
    body: getComputedStyle(document.body).fontFamily,
    control: getComputedStyle(document.querySelector('#location')!).fontFamily,
    svg: getComputedStyle(document.querySelector('#scene text')!).fontFamily,
    canvas: document.querySelector<HTMLCanvasElement>('#zoom')!.getContext('2d')!.font,
  }));
  expect(result.faces).toEqual([
    { family: 'Noto Sans CJK SC', weight: '400', status: 'loaded' },
    { family: 'Noto Sans CJK SC', weight: '700', status: 'loaded' },
  ]);
  for (const font of [result.body, result.control, result.svg, result.canvas]) {
    expect(font).toContain('Noto Sans CJK SC');
  }
  await page.getByRole('link', { name: '返回 Vis Lab' }).click();
  await expect(page).toHaveURL(/\/vislab\/$/);
  await page.getByLabel('搜索条目').fill('HIAF');
  await expect(page.locator('.card')).toHaveCount(1);
  await page.locator('.card').click();
  await expect(page).toHaveTitle(/HIAF 束流损失与探测机制/);
});

test('六个场景和三种探测机制均可切换，窄屏图解保持可读', async ({ page }) => {
  for (const [value, title] of [
    ['injection', 'BRing 注入'],
    ['linac', 'iLinac'],
    ['kicker', 'BRing 踢磁铁'],
    ['dipole', 'BRing 偏转磁铁'],
    ['quad', 'BRing 四极磁铁'],
    ['off', '无束流'],
  ]) {
    await page.locator('#location').selectOption(value);
    await expect(page.locator('#sceneTitle')).toContainText(title);
    expect(await page.locator('#scene').innerHTML()).not.toBe('');
  }
  for (const name of ['闪烁体探头', '自研电离室', '探测与读出链']) {
    const before = await page.locator('#chain').innerHTML();
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.locator('.tabs button.active')).toHaveText(name);
    expect(await page.locator('#chain').innerHTML()).not.toBe(before);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  if ((page.viewportSize()?.width ?? 1280) <= 600) {
    const diagram = page.locator('.diagram-scroll').first();
    expect(await diagram.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await diagram.evaluate((el) => {
      el.scrollLeft = 300;
    });
    expect(await diagram.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  }
});

test('持续有效按上升边沿计数，饱和后高阈值不产生触发', async ({ page }) => {
  await page.locator('#condition').selectOption('high');
  await page.locator('#structure').selectOption('cw');
  await expect(page.locator('#comparator')).toHaveText('持续有效');
  await expect(page.locator('#count')).toHaveText(/^1 次/);

  // Move into another 100 ms window: a continuously active signal has no new edge.
  await page.locator('[data-level="0"]').click();
  await page.locator('#step').click();
  await expect(page.locator('#comparator')).toHaveText('持续有效');
  await expect(page.locator('#count')).toHaveText(/^0 次/);

  await page.locator('#saturation').selectOption('on');
  await threshold(page, 80);
  await expect(page.locator('#analog')).toHaveText('可能削顶');
  await expect(page.locator('#count')).toHaveText(/^0 次/);
  await expect(page.locator('#comparator')).toHaveText('空闲 / 脉冲');
  await page.locator('#single').click();
  await expect(page.locator('#triggerStatus')).toContainText('未找到下一触发');

  await threshold(page, 40);
  await expect(page.locator('#comparator')).toHaveText('持续有效');
});

test('播放、时间步进和事件跳转共享当前位置，四种触发源可捕获', async ({ page }) => {
  await page.locator('#autoHold').selectOption('off');
  const before = await page.locator('#signalRange').innerText();
  await page.locator('#play').click();
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#signalRange')).not.toHaveText(before);
  await page.locator('#play').click();
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed', 'false');

  await page.locator('#reset').click();
  await page.locator('#step').click();
  await expect(page.locator('#signalRange')).not.toHaveText(before);
  await page.locator('#stepBack').click();
  await expect(page.locator('#signalRange')).toHaveText(before);
  await page.locator('#nextEvent').click();
  await expect(page.locator('#triggerStatus')).toContainText('事件位置');
  const next = await page.locator('#signalRange').innerText();
  await page.locator('#prevEvent').click();
  await expect(page.locator('#signalRange')).not.toHaveText(next);

  for (const source of ['analog', 'comparator', 'beam', 'operation']) {
    await page.locator('#reset').click();
    await page.locator('#trigger').selectOption(source);
    await page.locator('#single').click();
    await expect(page.locator('#triggerStatus')).toContainText('已触发');
    await expect(page.locator('#play')).toHaveAttribute('aria-pressed', 'false');
  }
});

test('时基缩放、A/B 测量与分析范围联动', async ({ page }) => {
  const initial = await page.locator('#range').innerText();
  await page.locator('#zoomIn').click();
  await expect(page.locator('#range')).not.toHaveText(initial);
  await page.locator('#cursors').click();
  await expect(page.locator('#measurement')).toContainText('Δt =');
  await page.locator('#goA').click();
  const atA = await page.locator('#signalRange').innerText();
  await page.locator('#goB').click();
  await expect(page.locator('#signalRange')).not.toHaveText(atA);
  await page.locator('#goBoth').click();
  await expect(page.locator('#cursorStatus')).toBeVisible();

  await page.locator('#overview').scrollIntoViewIfNeeded();
  const box = (await page.locator('#overview').boundingBox())!;
  const x1 = box.x + 62 + (box.width - 80) * 0.3;
  const x2 = box.x + 62 + (box.width - 80) * 0.6;
  await page.mouse.move(x1, box.y + 70);
  await page.mouse.down();
  await page.mouse.move(x2, box.y + 70, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('#analysisRange')).not.toHaveText('分析范围：0.00 μs 至 4.000 s');
  await page.locator('#analysisAll').click();
  await expect(page.locator('#analysisRange')).toHaveText('分析范围：0.00 μs 至 4.000 s');
});

test('桌面滚轮缩放和全屏切换', async ({ page, isMobile }) => {
  test.skip(isMobile, '滚轮和桌面全屏在桌面项目验证');
  await page.locator('#signal').scrollIntoViewIfNeeded();
  const before = await page.locator('#signalRange').innerText();
  const box = (await page.locator('#signal').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -300);
  await expect(page.locator('#signalRange')).not.toHaveText(before);
  await expect(page.locator('#signalRange')).toContainText('自由查看');
  await page.locator('#signalFollow').click();
  await expect(page.locator('#signalRange')).toContainText('跟随');

  await page.locator('#fullscreen').click();
  await expect(page.locator('#fullscreen')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#fullscreen').click();
  await expect(page.locator('#fullscreen')).toHaveAttribute('aria-pressed', 'false');
});
