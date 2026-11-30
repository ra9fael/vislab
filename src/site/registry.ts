import type { Entry, Meta } from '../content/meta-schema';

export type { Entry, Meta };

/**
 * 内容条目的运行时索引：构建期直接 import 每个 meta.json。
 *
 * 旧版链路是 meta.json → python → demos.json → fetch → 内嵌 fallback，四跳，
 * 两份数据会漂移（实际上已经漂移了）。现在 meta.json 是唯一真源，
 * 校验在构建期由 build/validate-content.ts 完成（zod 不进浏览器包），
 * 这里只做缺省值归一化。
 */

const metaModules = import.meta.glob<Partial<Meta>>('../content/*/meta.json', {
  eager: true,
  import: 'default',
});

const previewModules = import.meta.glob<string>('../content/*/preview.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

const KIND_DIR = { demo: 'demos', tutorial: 'tutorials' } as const;

function dirSlugOf(path: string): string {
  const parts = path.split('/');
  return parts[parts.length - 2] ?? '';
}

/** zod 的 default 只在构建期生效，运行时把缺省值补齐，避免 undefined 漏进组件 */
function normalize(raw: Partial<Meta>, dirSlug: string): Entry {
  const kind = raw.kind === 'tutorial' ? 'tutorial' : 'demo';
  const slug = raw.slug ?? dirSlug;
  const dir = KIND_DIR[kind];
  const previewKey = Object.keys(previewModules).find((key) => dirSlugOf(key) === dirSlug);

  return {
    kind,
    slug,
    dir,
    url: `${dir}/${slug}/`,
    title: raw.title ?? slug,
    description: raw.description ?? '',
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    date: raw.date ?? '',
    preview: raw.preview,
    previewUrl: previewKey ? previewModules[previewKey] : undefined,
    featured: raw.featured ?? false,
    renderer: raw.renderer ?? 'react',
    hidden: raw.hidden ?? false,
    lang: raw.lang ?? 'zh-CN',
    entry: raw.entry ?? 'main.tsx',
  };
}

function buildEntries(): Entry[] {
  return Object.entries(metaModules)
    .map(([path, raw]) => normalize(raw, dirSlugOf(path)))
    .sort((a, b) =>
      a.date === b.date ? a.slug.localeCompare(b.slug) : b.date.localeCompare(a.date),
    );
}

/** 全部条目（按日期倒序） */
export const entries = buildEntries();

/** 首页展示用（过滤掉 hidden） */
export const visibleEntries = entries.filter((entry) => !entry.hidden);

/** 「最新稿」导航指向的条目 */
export const featuredEntry = entries.find((entry) => entry.featured) ?? visibleEntries[0];
