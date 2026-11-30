import type { DeckSlide, SlideMeta, SlideModule } from './types';

/**
 * 把 `import.meta.glob` 收上来的 MDX 模块整理成有序的 slide 列表。
 *
 * 约定：文件名带两位序号（`01-cover.mdx`），按文件名排序即播放顺序 —— 不另外维护一份
 * 手工清单，少一处会漂移的地方。
 *
 * 每个 MDX 必须 `export const meta = { eyebrow, title, cover? }`，缺了直接抛错：
 * 标题是目录 / 目录墙 / 步进条的共用数据，静默降级会让这三处同时显示错内容。
 */
export function collectSlides(
  modules: Record<string, SlideModule>,
  groups: Record<string, number> = {},
): DeckSlide[] {
  const entries = Object.entries(modules).sort(([a], [b]) => a.localeCompare(b));
  if (!entries.length) throw new Error('collectSlides：没有找到任何 slide 模块');

  return entries.map(([path, module]) => {
    const id = (path.split('/').pop() ?? '').replace(/\.mdx$/, '');
    const meta = module.meta as SlideMeta | undefined;

    if (!meta?.title) {
      throw new Error(`${path} 缺少 export const meta = { title, eyebrow }`);
    }

    return {
      id,
      group: groups[id] ?? 0,
      eyebrow: meta.eyebrow ?? '',
      title: meta.title,
      cover: Boolean(meta.cover),
      Component: module.default,
    } satisfies DeckSlide;
  });
}
