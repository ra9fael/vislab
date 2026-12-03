#!/usr/bin/env node
/**
 * 把一个已经写好的独立 HTML 接进站点。
 *
 *   npm run add:page -- <文件.html> --slug my-page [--kind note] [--title "标题"]
 *
 * 做的事（与 docs/README 里的手工步骤一一对应）：
 *   1. 拷到 public/<dir>/<slug>/index.html —— <dir> 由 kind 决定，和站点同一份 KIND_DIR
 *   2. 生成 src/content/<slug>/meta.json（renderer=static）
 *   3. 用 Playwright 截一张 16:9 缩略图（--no-preview 可跳过）
 *   4. 跑一遍 gen，让首页立刻能看见
 *
 * 拒绝做的事：覆盖已存在的条目（除非 --force）、导入带外部资源或根路径引用的页面。
 * 后者会让 `npm run check:paths` 在 CI 里失败，与其上线后 404，不如现在就说。
 */
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { basename, extname, join, relative, resolve } from 'node:path';
import { KIND_DIR, ROOT } from './lib/entries.mjs';

const KINDS = Object.keys(KIND_DIR);
const SURFACES = ['card', 'index', 'hidden'];
const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

const HELP = `
用法：
  npm run add:page -- <文件.html> [选项]

必填：
  <文件.html>              要导入的 HTML 文件

选项：
  --slug <slug>            URL 段与小写目录名（默认从文件名推导，中文名必须显式传）
  --kind <kind>            ${KINDS.join(' | ')}（默认 note）
  --title <标题>           首页卡片标题（默认取文件名）
  --description <一句话>   卡片描述（默认空）
  --tags <a,b>             逗号分隔的标签（默认空）
  --date <YYYY-MM-DD>      发布日期（默认今天）
  --surface <档位>         ${SURFACES.join(' | ')}（默认 card）
  --preview-size <WxH>     缩略图视口（默认 1280x720，即 16:9）
  --preview-clip <选择器>  只截这个元素（适合幻灯片、固定舞台）
  --no-preview             不生成缩略图，卡片退化成文字占位
  --force                  目标已存在时仍然覆盖
  --help                   显示这段说明

例子：
  npm run add:page -- "C:\\Users\\me\\Downloads\\复盘.html" --slug postmortem --title "一次线上故障复盘"
  npm run add:page -- slides.html --slug my-deck --kind demo --preview-clip ".slide.active"
`.trim();

/** 极简参数解析：够用即可，不引第三方 CLI 依赖 */
function parseArgs(argv) {
  const options = { _: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith('--')) {
      options._.push(arg);
      continue;
    }
    const name = arg.slice(2);
    if (name === 'help' || name === 'force' || name === 'no-preview') {
      options[name] = true;
      continue;
    }
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) {
      fail(`--${name} 需要一个值`);
    }
    options[name] = value;
    index += 1;
  }
  return options;
}

function fail(message) {
  console.error(`\n[add:page] ${message}\n`);
  console.error('  用 --help 查看用法');
  process.exit(1);
}

function today() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/**
 * 与 scripts/check-dist.mjs 同一套判定：
 * 只查真正会加载资源的标签和 CSS url()，正文里的 <a href="https://..."> 不算。
 */
function findUnsafeRefs(html) {
  const problems = [];
  const assetTag = /<(script|link|img|iframe|source|video|audio)\b[^>]*>/gi;
  const attr = /\s(?:src|href|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
  const cssUrl = /url\(\s*['"]?([^'")]+)['"]?\s*\)/gi;
  const rootAbs = /^\/(?!\/)/;
  const external = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i;

  const check = (ref, where) => {
    if (!ref || ref.startsWith('#') || ref.startsWith('data:') || ref.startsWith('mailto:')) return;
    if (rootAbs.test(ref)) {
      problems.push(`${where} = ${ref}  ← 根路径，部署到 /<repo>/ 下会 404`);
    } else if (external.test(ref)) {
      problems.push(`${where} = ${ref}  ← 外部资源，违反「产物零外部请求」`);
    }
  };

  for (const tag of html.matchAll(assetTag)) {
    const found = attr.exec(tag[0]);
    if (found) check(found[1] ?? found[2] ?? '', `<${tag[1].toLowerCase()}>`);
  }
  for (const match of html.matchAll(cssUrl)) {
    check(match[1] ?? '', 'CSS url()');
  }

  return problems;
}

async function makePreview(htmlPath, targetPath, { size, clip }) {
  const { chromium } = await import('@playwright/test');
  const [width, height] = (size ?? '1280x720')
    .toLowerCase()
    .split('x')
    .map((value) => Number(value));

  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error(`--preview-size 需要形如 1280x720，收到 ${size}`);
  }

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto(`file:///${htmlPath.replace(/\\/g, '/')}`, { waitUntil: 'load' });
    await page.waitForTimeout(800);

    if (clip) {
      const box = await page.locator(clip).first().boundingBox();
      if (!box) throw new Error(`--preview-clip 找不到可见元素：${clip}`);
      await page.screenshot({ path: targetPath, clip: box });
    } else {
      await page.screenshot({ path: targetPath });
    }
  } finally {
    await browser.close();
  }
}

const options = parseArgs(process.argv.slice(2));

if (options.help || options._.length === 0) {
  console.log(HELP);
  process.exit(options.help ? 0 : 1);
}

const source = resolve(process.cwd(), options._[0]);
if (!existsSync(source) || !statSync(source).isFile()) fail(`找不到文件：${options._[0]}`);
if (extname(source).toLowerCase() !== '.html') fail('只接受 .html 文件');
if (['main', 'index'].includes(basename(source, extname(source))) && !options.slug) {
  fail('文件名是 index.html，无法推导 slug，请显式传 --slug');
}

const kind = options.kind ?? 'note';
if (!KINDS.includes(kind)) fail(`--kind 只能是 ${KINDS.join(' / ')}，收到 ${kind}`);
const dir = KIND_DIR[kind];

const rawSlug = options.slug ?? basename(source, extname(source));
if (!SLUG_RE.test(rawSlug)) {
  fail(
    `slug "${rawSlug}" 不合法：只能小写字母、数字、连字符，且不能以连字符开头。中文文件名请显式传 --slug。`,
  );
}
const slug = rawSlug;

const title = options.title ?? basename(source, extname(source));
if (!title.trim()) fail('--title 不能为空');

const description = options.description ?? '';
const tags = (options.tags ?? '')
  .split(',')
  .map((tag) => tag.trim())
  .filter(Boolean);
const date = options.date ?? today();
if (!isValidDate(date)) fail(`--date 需要真实日期，格式 YYYY-MM-DD，收到 ${date}`);
const surface = options.surface ?? 'card';
if (!SURFACES.includes(surface)) fail(`--surface 只能是 ${SURFACES.join(' / ')}`);

const contentDir = join(ROOT, 'src/content', slug);
const publicDir = join(ROOT, 'public', dir, slug);
const publicPage = join(publicDir, 'index.html');
const metaPath = join(contentDir, 'meta.json');
const previewPath = join(contentDir, 'preview.png');

if (!options.force && (existsSync(publicPage) || existsSync(metaPath))) {
  fail(
    `条目 ${dir}/${slug} 已存在（${relative(ROOT, publicPage)} 或 ${relative(ROOT, metaPath)}）。要覆盖加 --force。`,
  );
}

const html = readFileSync(source, 'utf8');
const unsafe = findUnsafeRefs(html);
if (unsafe.length) {
  console.error(`\n[add:page] 这个页面不是自包含的，先修掉这些再导入：\n`);
  for (const problem of unsafe) console.error(`  - ${problem}`);
  console.error(
    '\n  站点要求产物零外部请求（断网/被墙时也能打开），CI 的 npm run check:paths 会拦下同样的引用。',
  );
  console.error('  常见修法：把 CDN 上的 CSS/JS/字体下载进页面并内联，或改成本地相对路径。\n');
  process.exit(1);
}

mkdirSync(publicDir, { recursive: true });
mkdirSync(contentDir, { recursive: true });

if (resolve(publicPage) !== source) copyFileSync(source, publicPage);

const meta = {
  kind,
  slug,
  title,
  description,
  tags,
  date,
  ...(options['no-preview'] ? {} : { preview: 'preview.png' }),
  renderer: 'static',
  surface,
  lang: 'zh-CN',
};
writeFileSync(metaPath, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');

let previewOk = !options['no-preview'];
if (previewOk) {
  try {
    await makePreview(publicPage, previewPath, {
      size: options['preview-size'],
      clip: options['preview-clip'],
    });
  } catch (error) {
    previewOk = false;
    const { preview, ...withoutPreview } = meta;
    void preview;
    writeFileSync(metaPath, `${JSON.stringify(withoutPreview, null, 2)}\n`, 'utf8');
    console.warn(`[add:page] 缩略图生成失败，已从 meta.json 移除 preview：${error.message}`);
  }
}

// 生成索引与入口壳，让首页立刻能看见（纯静态条目不会产生入口壳）
for (const script of ['gen-shells.mjs', 'gen-index.mjs']) {
  const result = spawnSync(process.execPath, [join(ROOT, 'scripts', script)], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  if (result.status !== 0) fail(`${script} 执行失败`);
}

const url = `${dir}/${slug}/`;
console.log(`
[add:page] 已导入 ${kind} 条目
  页面    public/${dir}/${slug}/index.html
  元数据  src/content/${slug}/meta.json
  缩略图  ${previewOk ? 'src/content/' + slug + '/preview.png' : '未生成（卡片显示文字占位）'}
  地址    ./${url}

下一步：
  npm run preview:sub   → http://localhost:4173/vislab/${url}
  npm run verify        → 类型 / 格式 / 单测 / 构建 / 路径体检
  想在 e2e 里守住它：在 tests/e2e/site.spec.ts 的 ENTRIES 里加一行
    { path: './${url}', title: /标题关键词/ }
`);
