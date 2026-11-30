// 一次性：截取基线（v0-vanilla）与新构建的同尺寸截图，供人工/像素比对。
// 用法：node scripts/oneoff/screenshots.mjs
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { ROOT } from '../lib/entries.mjs';

const OUT = join(ROOT, '.shots');
mkdirSync(OUT, { recursive: true });

const pages = [
  { name: 'home', path: '/' },
  { name: 'tutorial-github-pages', path: '/tutorials/github-pages-deploy/' },
  { name: 'deck-slides101', path: '/demos/html-slides-101/' },
  { name: 'argus', path: '/demos/argus-waveform-zoom/' },
];

const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

const targets = [
  { label: 'baseline', base: 'http://localhost:4174' },
  { label: 'new', base: 'http://localhost:4173' },
];

const browser = await chromium.launch();

for (const target of targets) {
  for (const page of pages) {
    for (const vp of viewports) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
      });
      const tab = await context.newPage();
      const errors = [];
      tab.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      tab.on('pageerror', (err) => errors.push(String(err)));

      const url = target.base + page.path;
      await tab.goto(url, { waitUntil: 'networkidle' });
      await tab.waitForTimeout(400);

      const file = join(OUT, `${target.label}-${page.name}-${vp.name}.png`);
      await tab.screenshot({ path: file, fullPage: true });

      const title = await tab.title();
      console.log(
        `${target.label.padEnd(9)} ${page.name.padEnd(24)} ${vp.name.padEnd(8)} → ${title}` +
          (errors.length ? `\n   ⚠ console: ${errors.join(' | ')}` : ''),
      );
      await context.close();
    }
  }
}

await browser.close();
console.log(`\n截图目录：.shots/`);
