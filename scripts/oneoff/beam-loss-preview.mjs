// Stable card preview: pause on the same synthesized comparator edge after fonts load.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { ROOT } from '../lib/entries.mjs';

const contentDir = join(ROOT, 'src/content/hiaf-beam-loss');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(pathToFileURL(join(ROOT, 'public/demos/hiaf-beam-loss/index.html')).href);
  await page.locator('#reset').click();
  await page.locator('#nextEvent').click();
  // eslint-disable-next-line no-undef -- This callback runs inside Chromium.
  await page.evaluate(() => document.fonts.ready);

  // Only the preview composition changes: keep the title, scene and detector signal.
  await page.addStyleTag({
    content: `
      .toolbar, .timeline, .note, header nav { display: none !important; }
      body { min-height: 720px; }
      .shell { padding-top: 16px; }
      .main { min-height: 570px; }
    `,
  });
  await page.screenshot({
    path: join(contentDir, 'preview.png'),
    clip: { x: 0, y: 0, width: 1280, height: 720 },
  });
  const metaPath = join(contentDir, 'meta.json');
  const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
  meta.preview = 'preview.png';
  writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n');
  console.log('Generated src/content/hiaf-beam-loss/preview.png (1280 × 720)');
} finally {
  await browser.close();
}
