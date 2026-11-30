#!/usr/bin/env node
/**
 * 生成 public/demos.json（对外发布用的索引）。
 *
 * 真源是 src/content/<slug>/meta.json —— 站点本身直接打包 import 这些 meta，
 * 不再像旧版那样「meta.json → python 脚本 → demos.json → fetch → 内嵌 fallback」
 * 走四跳、还有两份数据会漂移。这里产出的 demos.json 只是给外部消费者用的快照。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readEntries, toIndexPayload } from './lib/entries.mjs';

const entries = readEntries();
const payload = toIndexPayload(entries);

const outDir = join(ROOT, 'public');
mkdirSync(outDir, { recursive: true });
const outFile = join(outDir, 'demos.json');
writeFileSync(outFile, JSON.stringify(payload, null, 2) + '\n', 'utf8');

console.log(`[gen-index] ${payload.items.length} 个条目 → public/demos.json`);
for (const item of payload.items) {
  const mark = item.featured ? '★' : ' ';
  console.log(`  ${mark} [${item.kind.padEnd(8)}] ${item.title}  →  ${item.url}`);
}

const hidden = entries.filter((e) => e.surface === 'hidden').length;
if (hidden) console.log(`  （另有 ${hidden} 个 surface=hidden 条目未写入索引）`);
