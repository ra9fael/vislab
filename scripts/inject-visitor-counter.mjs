#!/usr/bin/env node
/**
 * Add the optional Vercount loader to deployable multi-page HTML.
 *
 * The loader is inert on previews and other hosts. It only requests Vercount
 * on ra9fael.github.io URLs under /vislab/, and build:single runs afterward,
 * so offline single-file deliverables never receive it.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT } from './lib/entries.mjs';

const DIST = join(ROOT, 'dist');
const MARKER =
  '<script type="application/json" data-vislab-vercount data-src="https://events.vercount.one/js"></script>';
const LOADER = `<script>
(() => {
  if (location.hostname !== 'ra9fael.github.io' || !location.pathname.startsWith('/vislab/')) return;
  const load = () => {
    const config = document.querySelector('script[data-vislab-vercount][data-src]');
    if (!config) return;
    const tracker = document.createElement('script');
    tracker.src = config.dataset.src;
    tracker.async = true;
    tracker.fetchPriority = 'low';
    document.head.append(tracker);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load, { once: true });
  } else {
    load();
  }
})();
</script>`;

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory()
      ? walk(path)
      : entry.isFile() && entry.name.toLowerCase().endsWith('.html')
        ? [path]
        : [];
  });
}

let updated = 0;
for (const file of walk(DIST)) {
  const html = readFileSync(file, 'utf8');
  if (html.includes('data-vislab-vercount')) continue;

  const bodyEnd = html.toLowerCase().lastIndexOf('</body>');
  if (bodyEnd === -1) {
    throw new Error(`无法为 ${relative(DIST, file)} 注入 Vercount：找不到 </body>`);
  }

  writeFileSync(file, `${html.slice(0, bodyEnd)}${MARKER}\n${LOADER}\n${html.slice(bodyEnd)}`);
  updated += 1;
}

console.log(`[visitor-counter] 为 ${updated} 个部署页面加入受限 Vercount 加载器`);
