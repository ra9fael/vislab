// 一次性：列出首页的可访问性违规项
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
await page.goto('http://localhost:4173/vislab/');

const result = await new AxeBuilder({ page }).analyze();
for (const violation of result.violations) {
  console.log(`[${violation.impact}] ${violation.id} — ${violation.help}`);
  for (const node of violation.nodes.slice(0, 4)) {
    const detail = (node.failureSummary ?? '').split('\n').slice(1, 2).join(' ');
    console.log(`    ${node.target.join(' ')}  ${detail}`);
  }
}
await browser.close();
