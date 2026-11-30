import type { DeckSlide, SlideModule } from '@/shared/deck/types';
import { collectSlides } from '@/shared/deck/collect';

// 6 页，全部打进一个 chunk；分块加载留给 33 页的 winget deck
const modules = import.meta.glob<SlideModule>('./slides/*.mdx', { eager: true });

export const deckSlides: DeckSlide[] = collectSlides(modules);
