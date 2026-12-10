/* global document */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = process.cwd();
const shots = join(root, '.shots/beam-loss-monitoring');
mkdirSync(shots, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  });
  await page.goto(pathToFileURL(join(root, 'public/notes/beam-loss-monitoring/index.html')).href);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.slide-frame').screenshot({
    path: join(root, 'src/content/beam-loss-monitoring/preview.png'),
  });
  for (let index = 1; index <= 14; index += 1) {
    await page.locator('.slide-frame').screenshot({
      path: join(shots, `${String(index).padStart(2, '0')}.png`),
    });
    if (index < 14) await page.locator('#nextBtn').click();
  }
} finally {
  await browser.close();
}
