#!/usr/bin/env node
/**
 * 一次性转换器：把旧版 winget deck（33 张，中文写死在 HTML、英文放在 JS 数组里）
 * 转成 66 个 MDX（zh/ 与 en/ 各 33 个）。
 *
 * 跑完就可以删掉这个脚本 —— 它只是迁移工具，不是长期构建步骤。
 * 保留在仓库里是为了让「转换规则」可查、可重跑。
 *
 *   node scripts/oneoff/winget-to-mdx.mjs
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/entries.mjs';

const SRC = join(ROOT, 'public/tutorials/winget-pkgs-contribute/index.html');
const OUT = join(ROOT, 'src/content/winget-pkgs-contribute/slides');

/**
 * 源文件优先取 public/ 下的旧副本；迁移完成后它会被删掉，
 * 所以兜底从 v0-vanilla 这个基线 tag 里取 —— 转换始终可重跑。
 */
const html = existsSync(SRC)
  ? readFileSync(SRC, 'utf8')
  : execSync('git show v0-vanilla:demos/winget-pkgs-contribute/winget-pkgs-contribute.html', {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    });

/* ---------------- 中文：从 DOM 结构里切 ---------------- */

const sections = html
  .split(/<section class="slide/)
  .slice(1)
  .map((chunk) => {
    // 第一页是 `slide cover active`，其余封面页是 `slide cover`
    const isCover = /^ cover/.test(chunk);
    const openEnd = chunk.indexOf('>') + 1;
    const closeAt = chunk.indexOf('</section>');
    return { isCover, inner: chunk.slice(openEnd, closeAt) };
  });

const BR = /<br\s*\/?>/gi;

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

/** 取纯文本：标签剥掉、<br> 变空格、实体还原 */
function plain(raw, brAs = ' ') {
  return decodeEntities(
    String(raw ?? '')
      .replace(BR, brAs)
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function sliceBetween(text, startMarker, endMarker) {
  const start = text.indexOf(startMarker);
  if (start === -1) return '';
  const from = start + startMarker.length;
  const end = endMarker ? text.indexOf(endMarker, from) : -1;
  return (end === -1 ? text.slice(from) : text.slice(from, end)).trim();
}

const zhSlides = sections.map(({ isCover, inner }) => {
  const eyebrow = sliceBetween(inner, '<div class="eyebrow">', '</div>');
  const h1 = sliceBetween(inner, '<h1>', '</h1>');
  const h2 = sliceBetween(inner, '<h2>', '</h2>');
  const title = h1 || h2;

  if (isCover) {
    const badge = sliceBetween(inner, '<div class="cover-badge">', '</div></div>');
    return {
      isCover,
      eyebrow: plain(eyebrow),
      title: plain(title, '\n'),
      sub: sliceBetween(inner, '<div class="sub">', '<div class="meta">').replace(/<\/div>$/, ''),
      meta: sliceBetween(inner, '<div class="meta">')
        .replace(/<\/div>\s*$/, '')
        .replace(/<\/section>?$/, ''),
      badge: badge ? badge + '</div>' : '',
      body: '',
    };
  }

  const rawBody = sliceBetween(inner, '<div class="body">');
  return {
    isCover,
    eyebrow: plain(eyebrow),
    title: plain(title, '\n'),
    sub: '',
    meta: '',
    badge: '',
    // 最后一个 </div> 是 .body 自己的收尾
    body: rawBody.replace(/<\/div>\s*$/, ''),
  };
});

/* ---------------- 英文：从 JS 数组里取 ---------------- */

function extractEnglishArrays() {
  const arrays = {};
  const re = /const _(P\d) = \/\*[^*]*\*\/\s*(\[[\s\S]*?\n\]);/g;
  let match;
  while ((match = re.exec(html))) {
    arrays[match[1]] = new Function(`return ${match[2]}`)();
  }
  return Object.keys(arrays)
    .sort()
    .flatMap((key) => arrays[key]);
}

const enSlides = extractEnglishArrays();

if (zhSlides.length !== enSlides.length) {
  console.warn(`⚠ 中英页数不一致：zh=${zhSlides.length} en=${enSlides.length}`);
}

/* ---------------- 代码块：推断语言 ---------------- */

function inferLang(code) {
  if (/PackageIdentifier:|ManifestType:|ManifestVersion:/.test(code)) return 'yaml';
  if (/^\s*(git |cd |mkdir|ls |cp |rm |mv )/m.test(code)) return 'bash';
  if (/\$[A-Za-z]+ *=|wingetcreate|^winget |Set-[A-Z]|\.ps1|SandboxTest/m.test(code)) {
    return 'powershell';
  }
  if (/^[A-Za-z]:\\|>(?=\s|$)/m.test(code)) return 'powershell';
  return 'text';
}

/**
 * 块级标签必须各自独占一行，否则 MDX 会把同一行里的 <h3>…</h3><ul> 当成行内 JSX，
 * 报 "Expected a closing tag for <ul> before the end of paragraph"。
 * 行内标签（span/b/code/br）保持原样，不要动。
 */
const BLOCK_TAGS = new Set([
  'div',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'p',
  'table',
  'thead',
  'tbody',
  'tr',
  'td',
  'th',
  'pre',
  'section',
  'blockquote',
  'figure',
  'figcaption',
]);

/**
 * 转义 markdown 特殊字符（只处理标签之外的文本段）。
 *
 * 为什么必须做：行内 JSX 的子节点仍按 markdown 解析，代码片段里的星号
 * 会和同一行的另一个星号配成「强调」，直接让编译失败（这个 deck 里
 * 讲 sparse-checkout 通配模式的那一页就是活例子）。转义后渲染结果不变。
 */
const MD_SPECIAL = new Set(['*', '_', '[', ']', '`', '~']);

function escapeMarkdown(text) {
  return text
    .split(/(<[^>]+>)/)
    .map((part, index) => {
      // 奇数下标是标签，原样保留
      if (index % 2 === 1) return part;

      let out = '';
      for (const char of part) {
        // 反斜杠必须先转义，否则 code 里的 `\Links\` 会把后面的 < 当成转义
        if (char === '\\') out += '\\\\';
        else if (MD_SPECIAL.has(char)) out += `\\${char}`;
        else out += char;
      }

      return out
        .replace(/^(\s*)(#{1,6}\s)/gm, '$1\\$2')
        .replace(/^(\s*)([-+]\s)/gm, '$1\\$2')
        .replace(/^(\s*)>\s/gm, '$1\\> ');
    })
    .join('');
}

function breakBlockTags(text) {
  return text
    .replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g, (tag, name) =>
      BLOCK_TAGS.has(String(name).toLowerCase()) ? `\n${tag}\n` : tag,
    )
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

/* ---------------- HTML → JSX ---------------- */

function styleToObject(styleText) {
  const pairs = styleText
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const index = part.indexOf(':');
      const key = part.slice(0, index).trim();
      const value = part.slice(index + 1).trim();
      const camel = key.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      return `${camel}: ${JSON.stringify(value)}`;
    });
  return `style={{ ${pairs.join(', ')} }}`;
}

const codeBlocks = [];

/* 重新实现：toJsx 里同时记录原始代码 */
function toJsxWithCode(source) {
  let text = String(source ?? '');
  const raws = [];

  text = text.replace(/<pre>([\s\S]*?)<\/pre>/g, (_, code) => {
    const raw = decodeEntities(
      code
        .replace(BR, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/\n{3,}/g, '\n\n'),
    ).trimEnd();
    const lang = inferLang(raw);
    codeBlocks.push({ lang, lines: raw.split('\n').length });
    raws.push(raw);
    return `<@@CODE${raws.length - 1}@@>`;
  });

  text = text.replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');
  text = text
    .replace(/\sclass=/g, ' className=')
    .replace(/<br\s*\/?>/gi, '<br />')
    .replace(/<hr\s*\/?>/gi, '<hr />')
    .replace(/<(img|input)([^>]*?)\/?>/gi, '<$1$2 />')
    .replace(/style="([^"]*)"/g, (_, styleText) => styleToObject(styleText))
    .replace(/<span className="inline">([\s\S]*?)<\/span>/g, '<code>$1</code>');

  // 文本节点的 markdown 转义：必须在还原代码块之前，否则会把 JSON 里的转义符也加倍
  text = escapeMarkdown(text.replace(/^\s*<!--[\s\S]*?-->\s*$/gm, ''));

  // 先断块级标签，再还原代码块 —— 否则代码里的 `<user>` 这类尖括号会被当成标签切开
  text = breakBlockTags(text);

  text = text.replace(/<@@CODE(\d+)@@>/g, (_, index) => {
    const raw = raws[Number(index)];
    const lang = inferLang(raw);
    return `<pre data-lang="${lang}" className="code">{${JSON.stringify(raw)}}</pre>`;
  });

  return text;
}

/* ---------------- 文件名 ---------------- */

function toFileSlug(title, index) {
  const ascii = String(title)
    .normalize('NFKD')
    .replace(/[^\p{ASCII}]/gu, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 44)
    .replace(/-$/, '');
  const base = ascii || 'slide';
  return `${String(index + 1).padStart(2, '0')}-${base}`;
}

/* ---------------- 分组（沿用旧版 groupOf 的分段） ---------------- */

const groupOf = (i) =>
  i <= 1 ? 0 : i <= 3 ? 1 : i <= 9 ? 2 : i <= 17 ? 3 : i <= 23 ? 4 : i <= 27 ? 5 : i <= 30 ? 6 : 7;

/* ---------------- 生成 ---------------- */

// 只清理自己生成的 *.mdx，别动 index.ts（那是手写的语言入口）
for (const lang of ['zh', 'en']) {
  const dir = join(OUT, lang);
  mkdirSync(dir, { recursive: true });
  if (!existsSync(dir)) continue;
  for (const file of readdirSync(dir)) {
    if (file.endsWith('.mdx')) rmSync(join(dir, file));
  }
}

/** 所有 slide 都带上 CodeBlock 的 import：没有代码块的页面用不到它，tree-shaking 会去掉 */
const CODE_IMPORT = `import { CodeBlock } from '@/shared/deck/CodeBlock';\n\n`;

const usedSlugs = new Set();
const manifest = [];

const total = Math.max(zhSlides.length, enSlides.length);

for (let index = 0; index < total; index += 1) {
  const zh = zhSlides[index] ?? { isCover: false, title: `Slide ${index + 1}`, body: '' };
  const en = enSlides[index] ?? null;

  let slug = toFileSlug(en?.t ? plain(en.t, ' ') : zh.title, index);
  let suffix = 1;
  while (usedSlugs.has(slug)) {
    suffix += 1;
    slug = `${toFileSlug(en?.t ? plain(en.t, ' ') : zh.title, index)}-${suffix}`;
  }
  usedSlugs.add(slug);

  manifest.push({ id: slug, group: groupOf(index) });

  const isCover = zh.isCover;

  /* ---- 中文 ---- */
  const zhMeta = [
    `  eyebrow: ${JSON.stringify(zh.eyebrow)}`,
    `  title: ${JSON.stringify(zh.title)}`,
    isCover ? '  cover: true' : null,
  ]
    .filter(Boolean)
    .join(',\n');

  const zhBody = isCover
    ? [
        zh.badge ? badgeToJsx(zh.badge) : '',
        zh.sub ? `<div className="sub">\n\n${toJsxWithCode(zh.sub)}\n\n</div>` : '',
        zh.meta ? `<div className="meta">\n\n${toJsxWithCode(zh.meta)}\n\n</div>` : '',
      ]
        .filter(Boolean)
        .join('\n\n')
    : toJsxWithCode(zh.body);

  writeFileSync(
    join(OUT, 'zh', `${slug}.mdx`),
    `${CODE_IMPORT}export const meta = {\n${zhMeta},\n};\n\n${zhBody}\n`,
    'utf8',
  );

  /* ---- 英文 ---- */
  if (en) {
    const enMeta = [
      `  eyebrow: ${JSON.stringify(plain(en.e ?? ''))}`,
      `  title: ${JSON.stringify(plain(en.t ?? '', '\n'))}`,
      isCover ? '  cover: true' : null,
    ]
      .filter(Boolean)
      .join(',\n');

    const enBody = isCover
      ? [
          zh.badge ? badgeToJsx(zh.badge) : '',
          en.sub ? `<div className="sub">\n\n${toJsxWithCode(en.sub)}\n\n</div>` : '',
          en.meta ? `<div className="meta">\n\n${toJsxWithCode(en.meta)}\n\n</div>` : '',
        ]
          .filter(Boolean)
          .join('\n\n')
      : toJsxWithCode(en.b ?? '');

    writeFileSync(
      join(OUT, 'en', `${slug}.mdx`),
      `${CODE_IMPORT}export const meta = {\n${enMeta},\n};\n\n${enBody}\n`,
      'utf8',
    );
  }
}

/** 封面右上角的装饰徽章，两种语言共用（只有图标和固定字样） */
function badgeToJsx(badge) {
  const big = plain(sliceBetween(badge, '<span class="big">', '</span>'));
  const small = plain(sliceBetween(badge, '<span class="small">', '</span>'));
  return `<div className="cover-badge" aria-hidden="true">\n  <span className="big">${big}</span>\n  <span className="small">${small}</span>\n</div>`;
}

writeFileSync(
  join(ROOT, 'src/content/winget-pkgs-contribute/groups.generated.ts'),
  `// 由 scripts/oneoff/winget-to-mdx.mjs 生成，分组沿用旧版 groupOf 的分段\n` +
    `export const slideGroups: Record<string, number> = ${JSON.stringify(
      Object.fromEntries(manifest.map((item) => [item.id, item.group])),
      null,
      2,
    )};\n`,
  'utf8',
);

const byLang = codeBlocks.reduce((acc, block) => {
  acc[block.lang] = (acc[block.lang] ?? 0) + 1;
  return acc;
}, {});

console.log(
  `[convert] 中文 ${zhSlides.length} 页 / 英文 ${enSlides.length} 页 → 共 ${total} 组 MDX`,
);
console.log(`[convert] 代码块 ${codeBlocks.length} 个，语言分布：${JSON.stringify(byLang)}`);
console.log(`[convert] 分组：${JSON.stringify(manifest.map((m) => m.group))}`);
console.log(`[convert] 输出目录：src/content/winget-pkgs-contribute/slides/{zh,en}/`);
