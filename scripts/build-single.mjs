#!/usr/bin/env node
/**
 * 产出 dist/single/：每条一份自包含 HTML（CSS/JS 全部内联，file:// 双击可开）。
 *
 * 为什么逐条构建：vite-plugin-singlefile 要求单入口，且 inlineDynamicImports
 * 与代码分割互斥。4 条内容跑 4 次 vite build，慢几百毫秒，换来配置简单可靠。
 *
 * 产物路径与 dist/ 对齐（dist/single/demos/<slug>/index.html），方便对照排查。
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { readReactEntries, ROOT } from './lib/entries.mjs';

const TMP_ROOT = join(ROOT, '.single-tmp');
const OUT_ROOT = join(ROOT, 'dist/single');
const VITE_BIN = join(ROOT, 'node_modules/vite/bin/vite.js');

const entries = readReactEntries();
if (!entries.length) {
  console.warn('[single] 没有 renderer=react 的条目，跳过');
  process.exit(0);
}

rmSync(TMP_ROOT, { recursive: true, force: true });
mkdirSync(OUT_ROOT, { recursive: true });

let failed = 0;

for (const entry of entries) {
  const relEntry = relative(ROOT, entry.entryPath).replace(/\\/g, '/');
  const tmpDir = join(TMP_ROOT, entry.slug);

  console.log(`\n[single] ${entry.dir}/${entry.slug} …`);
  const result = spawnSync(
    process.execPath,
    [VITE_BIN, 'build', '--config', 'vite.single.config.ts', '--mode', 'production'],
    {
      cwd: ROOT,
      stdio: 'inherit',
      env: {
        ...process.env,
        SINGLE_ENTRY: relEntry,
        SINGLE_OUTDIR: relative(ROOT, tmpDir).replace(/\\/g, '/'),
      },
    },
  );

  if (result.status !== 0) {
    console.error(`[single] ${entry.slug} 构建失败`);
    failed += 1;
    continue;
  }

  const produced = join(tmpDir, relEntry);
  if (!existsSync(produced)) {
    console.error(`[single] 找不到产物：${relative(ROOT, produced)}`);
    failed += 1;
    continue;
  }

  const target = join(OUT_ROOT, relEntry);
  mkdirSync(dirname(target), { recursive: true });
  cpSync(produced, target);

  // 真正的验收：产物必须完全自包含 —— 没有任何外链脚本/样式/字体
  const html = readFileSync(target, 'utf8');
  const leaks = [
    ...html.matchAll(/<script\b[^>]*\ssrc=/gi),
    ...html.matchAll(/<link\b[^>]*\srel=["']?stylesheet/gi),
    ...html.matchAll(/url\(\s*["']?(?:https?:)?\/\//gi),
    ...html.matchAll(/@import\s+(?:url\()?["']/gi),
  ];

  if (leaks.length) {
    console.error(`[single] ${relEntry} 未完全内联，残留 ${leaks.length} 处外部引用`);
    failed += 1;
    continue;
  }

  const kb = (statSync(target).size / 1024).toFixed(0);
  console.log(`[single] → dist/single/${relEntry}  (${kb} KB，完全自包含)`);
}

rmSync(TMP_ROOT, { recursive: true, force: true });

if (failed) {
  console.error(`\n[single] ${failed} 个条目失败`);
  process.exit(1);
}
console.log(`\n[single] 完成：${entries.length} 个单文件 HTML → dist/single/`);
