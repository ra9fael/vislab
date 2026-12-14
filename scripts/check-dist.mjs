#!/usr/bin/env node
/**
 * 产物体检：dist/ 里不允许出现
 *   1. 以 / 开头的资源引用（项目站点挂在 /<repo>/ 下会 404）
 *   2. 指向未批准外部域名的资源引用
 *
 * 注意只检查「真加载资源」的标签（script/link/img/iframe/source/video/audio）
 * 和 CSS 里的 url()。正文里的 <a href="https://..."> 是可点击外链，不算违规。
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT } from './lib/entries.mjs';

const DIST = join(ROOT, 'dist');

const ASSET_TAG = /<(script|link|img|iframe|source|video|audio)\b[^>]*>/gi;
const ATTR = /\s(data-src|src|href|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const CSS_URL = /url\(\s*['"]?([^'")]+)['"]?\s*\)/gi;
const ROOT_ABS = /^\/(?!\/)/;
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i;
const ALLOWED_EXTERNAL_SCRIPT = 'https://events.vercount.one/js';

function walk(dir) {
  const out = [];
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) out.push(...walk(p));
    else if (/\.(html?|css)$/i.test(d.name)) out.push(p);
  }
  return out;
}

if (!existsSync(DIST)) {
  console.error('[check] 找不到 dist/，请先运行 npm run build');
  process.exit(1);
}

const problems = [];

for (const file of walk(DIST)) {
  const rel = relative(DIST, file).replace(/\\/g, '/');
  const isCss = file.toLowerCase().endsWith('.css');
  const content = readFileSync(file, 'utf8');

  const refs = [];
  if (isCss) {
    for (const m of content.matchAll(CSS_URL)) refs.push({ ref: m[1], where: `url(${m[1]})` });
  } else {
    for (const tag of content.matchAll(ASSET_TAG)) {
      for (const attr of tag[0].matchAll(new RegExp(ATTR.source, 'gi'))) {
        const value = attr[2] ?? attr[3] ?? '';
        refs.push({
          ref: value,
          where: tag[1].toLowerCase(),
          attr: attr[1].toLowerCase(),
          type: /\stype\s*=\s*["']([^"']*)["']/i.exec(tag[0])?.[1]?.toLowerCase(),
        });
      }
    }
  }

  for (const { ref, where, attr, type } of refs) {
    if (!ref || ref.startsWith('#') || ref.startsWith('data:') || ref.startsWith('mailto:'))
      continue;
    if (ROOT_ABS.test(ref)) {
      problems.push(`${rel}  ${where}  ${ref}   ← 根路径引用，子路径部署会 404`);
    } else if (EXTERNAL.test(ref)) {
      if (
        where === 'script' &&
        attr === 'data-src' &&
        type === 'application/json' &&
        ref === ALLOWED_EXTERNAL_SCRIPT
      )
        continue;
      problems.push(`${rel}  ${where}  ${ref}   ← 未批准的外部资源`);
    }
  }
}

const htmlCount = walk(DIST).filter((f) => f.toLowerCase().endsWith('.html')).length;

if (problems.length) {
  console.error(`[check] 发现 ${problems.length} 处问题：`);
  for (const p of problems) console.error('  ' + p);
  process.exit(1);
}

console.log(`[check] 通过：${htmlCount} 个 HTML，无根路径引用、无未批准外部资源`);
