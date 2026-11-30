#!/usr/bin/env node
/**
 * 把 dist/ 挂在子路径下预览，模拟真实部署形态（https://<user>.github.io/<repo>/）。
 *
 * 为什么不用 `python -m http.server`：它只能挂根路径，验证不出子路径下的路径错误。
 * 为什么不用 `vite preview`：它的 base 必须与构建 base 一致，没法单独改前缀。
 *
 *   node scripts/serve-dist.mjs --port 4173 --base /vislab/
 *   → http://localhost:4173/vislab/
 *
 * 零依赖、只读、不写盘。CI 的 Playwright 也用它。
 */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { ROOT } from './lib/entries.mjs';

const argv = process.argv.slice(2);
const argOf = (name, fallback) => {
  const index = argv.indexOf(name);
  return index === -1 ? fallback : argv[index + 1];
};

const PORT = Number(argOf('--port', '4173'));
const DIST = join(ROOT, 'dist');

// 归一化成 "/vislab" 形式（不带尾斜杠），根路径为空串
const BASE = (argOf('--base', '/') ?? '/').replace(/\/+$/, '');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

async function resolveFile(urlPath) {
  // 去掉 base 前缀
  let rel = urlPath;
  if (BASE && rel.startsWith(BASE)) rel = rel.slice(BASE.length);
  if (!rel.startsWith('/')) return null;

  const safe = normalize(decodeURIComponent(rel)).replace(/^(\.\.[/\\])+/, '');
  const candidates = safe.endsWith('/')
    ? [join(DIST, safe, 'index.html')]
    : [join(DIST, safe), join(DIST, safe, 'index.html')];

  for (const candidate of candidates) {
    if (!candidate.startsWith(DIST)) return null; // 挡住目录穿越
    try {
      const info = await stat(candidate);
      if (info.isFile()) return candidate;
    } catch {
      // 继续尝试下一个候选
    }
  }
  return null;
}

const server = createServer(async (req, res) => {
  const urlPath = new URL(req.url ?? '/', 'http://localhost').pathname;

  // 根路径跳到 base，方便肉眼验证
  if (urlPath === '/' && BASE) {
    res.writeHead(302, { location: `${BASE}/` }).end();
    return;
  }

  const file = await resolveFile(urlPath);
  if (!file) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(`404 ${urlPath}\n（dist/ 里没有对应的文件）`);
    console.warn(`  404  ${urlPath}`);
    return;
  }

  res.writeHead(200, {
    'content-type': MIME[extname(file)] ?? 'application/octet-stream',
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(res);
});

server.listen(PORT, () => {
  console.log(`[serve] http://localhost:${PORT}${BASE || ''}/  ←  ${DIST}`);
  console.log(
    '[serve] 这就是线上形态：站点挂在 <repo> 子路径下，任何 / 开头的资源引用都会在这里 404',
  );
});
