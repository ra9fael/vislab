import type { DeckSlide, SlideModule } from '@/shared/deck/types';
import { collectSlides } from '@/shared/deck/collect';
import { slideGroups } from '../../groups.generated';

/**
 * 一种语言一棵「content tree」，整棵树是一个 chunk（33 页约几十 KB）。
 *
 * 为什么不做「每页一个 chunk」：目录与目录墙需要一次拿到全部标题，
 * 逐页懒加载要么先加载 33 份 meta，要么目录打开时闪一下 —— 得不偿失。
 * 切语言则是整棵树换掉，一次 fetch，语义清晰。
 */
const modules = import.meta.glob<SlideModule>('./*.mdx', { eager: true });

export const slides: DeckSlide[] = collectSlides(modules, slideGroups);

export default slides;
