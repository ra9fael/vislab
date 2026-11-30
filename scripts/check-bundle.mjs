#!/usr/bin/env node
/**
 * 体积预算：防止依赖悄悄膨胀。
 * 单块 gzip 上限 250 KB，全站 JS gzip 上限 700 KB；超了 CI 直接红。
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { ROOT } from './lib/entries.mjs';

const DIST = join(ROOT, 'dist');
const PER_CHUNK_LIMIT = 250 * 1024;
const TOTAL_LIMIT = 700 * 1024;

if (!existsSync(DIST)) {
  console.error('[bundle] 找不到 dist/，请先运行 npm run build');
  process.exit(1);
}

const assetsDir = join(DIST, 'assets');
if (!existsSync(assetsDir)) {
  console.log('[bundle] 没有 dist/assets，视为空构建');
  process.exit(0);
}

const rows = readdirSync(assetsDir)
  .filter((f) => f.endsWith('.js'))
  .map((f) => {
    const path = join(assetsDir, f);
    const raw = statSync(path).size;
    const gz = gzipSync(readFileSync(path)).length;
    return { file: f, raw, gz };
  })
  .sort((a, b) => b.gz - a.gz);

const totalGz = rows.reduce((s, r) => s + r.gz, 0);
const kb = (n) => (n / 1024).toFixed(1).padStart(7) + ' KB';

console.log('[bundle] JS 分块（gzip 降序）：');
for (const r of rows) console.log(`  ${kb(r.gz)}  ${r.file}`);
console.log(`  ${kb(totalGz)}  合计 ${rows.length} 块`);

const offenders = rows.filter((r) => r.gz > PER_CHUNK_LIMIT);
let bad = false;
if (offenders.length) {
  bad = true;
  console.error(`\n[bundle] 单块超过 ${PER_CHUNK_LIMIT / 1024} KB：`);
  for (const r of offenders) console.error(`  ${r.file}  ${kb(r.gz)}`);
}
if (totalGz > TOTAL_LIMIT) {
  bad = true;
  console.error(`\n[bundle] 全站 JS ${kb(totalGz)} 超过预算 ${TOTAL_LIMIT / 1024} KB`);
}

if (bad) process.exit(1);
console.log('[bundle] 通过：体积在预算内');
