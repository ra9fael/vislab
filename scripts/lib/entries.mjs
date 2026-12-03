/**
 * 站点内容条目的唯一发现逻辑。
 *
 * 谁在用它：
 *   - vite.config.ts      → 生成 MPA 的 rollupOptions.input
 *   - scripts/gen-shells  → 为每个 React 条目生成 HTML 入口壳
 *   - scripts/gen-index   → 生成 public/demos.json
 *   - scripts/build-single → 逐条产出单文件 HTML
 *
 * 真源：src/content/<目录>/meta.json
 * 约定：kind 决定公开 URL 的前缀（demo → demos/，tutorial → tutorials/，note → notes/）
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const CONTENT_DIR = join(ROOT, 'src/content');

/** kind → 公开 URL 前缀目录 */
export const KIND_DIR = { demo: 'demos', tutorial: 'tutorials', note: 'notes' };

/** 曝光档位：card = 首页卡片 + 索引，index = 只进索引，hidden = 只可直链 */
const SURFACES = new Set(['card', 'index', 'hidden']);

function normalizeSurface(value) {
  return SURFACES.has(value) ? value : 'card';
}

/**
 * 读取全部条目。按 date 降序、slug 升序排列。
 * @returns {Array<{
 *   slug: string, kind: 'demo' | 'tutorial' | 'note', dir: string, url: string,
 *   renderer: 'react' | 'static', title: string, description: string,
 *   tags: string[], date: string, preview: string, featured: boolean,
 *   surface: 'card' | 'index' | 'hidden', lang: string,
 *   contentDir: string, metaPath: string, entryPath: string, sourceEntry: string,
 * }>}
 */
export function readEntries() {
  if (!existsSync(CONTENT_DIR)) return [];

  return readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => {
      const contentDir = join(CONTENT_DIR, d.name);
      const metaPath = join(contentDir, 'meta.json');
      if (!existsSync(metaPath)) {
        console.warn(`[entries] 跳过 src/content/${d.name}：缺少 meta.json`);
        return null;
      }
      const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
      const slug = meta.slug ?? d.name;
      const kind = meta.kind === 'tutorial' || meta.kind === 'note' ? meta.kind : 'demo';
      const dir = KIND_DIR[kind];

      return {
        ...meta,
        slug,
        kind,
        dir,
        url: `${dir}/${slug}/`,
        renderer: meta.renderer === 'static' ? 'static' : 'react',
        title: meta.title ?? slug,
        description: meta.description ?? '',
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        date: meta.date ?? '',
        preview: meta.preview ?? '',
        featured: Boolean(meta.featured),
        surface: normalizeSurface(meta.surface),
        lang: meta.lang ?? 'zh-CN',
        contentDir,
        metaPath,
        // React 条目的构建入口（由 gen-shells 生成）
        entryPath: join(ROOT, dir, slug, 'index.html'),
        // React 条目的源码入口
        sourceEntry: join(contentDir, meta.entry ?? 'main.tsx'),
      };
    })
    .filter(Boolean)
    .sort((a, b) =>
      a.date === b.date ? a.slug.localeCompare(b.slug) : b.date.localeCompare(a.date),
    );
}

/** 只取参与 MPA 构建的 React 条目 */
export function readReactEntries() {
  return readEntries().filter((e) => e.renderer === 'react');
}

/** 对外发布用的索引数据（写进 public/demos.json） */
export function toIndexPayload(entries) {
  return {
    generated: 'scripts/gen-index.mjs',
    items: entries
      .filter((e) => e.surface !== 'hidden')
      .map((e) => ({
        kind: e.kind,
        slug: e.slug,
        surface: e.surface,
        title: e.title,
        description: e.description,
        tags: e.tags,
        date: e.date,
        preview: e.preview,
        featured: e.featured,
        url: e.url,
      })),
  };
}
