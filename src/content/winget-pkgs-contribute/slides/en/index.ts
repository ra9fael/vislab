import type { DeckSlide, SlideModule } from '@/shared/deck/types';
import { collectSlides } from '@/shared/deck/collect';
import { slideGroups } from '../../groups.generated';

const modules = import.meta.glob<SlideModule>('./*.mdx', { eager: true });

export const slides: DeckSlide[] = collectSlides(modules, slideGroups);

export default slides;
