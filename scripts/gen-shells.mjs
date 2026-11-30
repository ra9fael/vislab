#!/usr/bin/env node
/**
 * 为每个 React 条目生成 HTML 入口壳（MPA 的构建入口）。
 *
 * 为什么需要：Vite 的多页构建要求入口是磁盘上真实的 .html 文件。
 * 这些文件全部由本脚本生成并 git 忽略，不要手改 —— 要改就改 src/content/<slug>/meta.json。
 */
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, relative } from 'node:path';
import { readReactEntries, ROOT } from './lib/entries.mjs';

const MARKER = '<!-- 自动生成：scripts/gen-shells.mjs · 请勿手改 -->';

/** 把绝对路径转成 Vite 能解析的项目根相对路径（posix 风格） */
function toRootPath(abs) {
  return '/' + relative(ROOT, abs).replace(/\\/g, '/');
}

function escapeAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function renderShell(entry) {
  const src = toRootPath(entry.sourceEntry);
  return `${MARKER}
<!doctype html>
<html lang="${escapeAttr(entry.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeAttr(entry.title)} · Vis Lab</title>
<meta name="description" content="${escapeAttr(entry.description)}">
</head>
<body>
<div id="root"></div>
<script type="module" src="${src}"></script>
</body>
</html>
`;
}

let written = 0;
let skipped = 0;

for (const entry of readReactEntries()) {
  const shell = renderShell(entry);
  mkdirSync(dirname(entry.entryPath), { recursive: true });

  if (existsSync(entry.entryPath)) {
    const existing = readFileSync(entry.entryPath, 'utf8');
    // 只覆盖自己生成的文件，避免误删手写入口
    if (!existing.startsWith(MARKER)) {
      console.warn(
        `  ! 跳过 ${entry.dir}/${entry.slug}/index.html：不是本脚本生成的，请先手工确认`,
      );
      skipped += 1;
      continue;
    }
    if (existing === shell) continue;
  }

  writeFileSync(entry.entryPath, shell, 'utf8');
  console.log(`  + ${entry.dir}/${entry.slug}/index.html`);
  written += 1;
}

console.log(`[gen-shells] 写入 ${written} 个入口壳，跳过 ${skipped} 个`);
