import { useState, type MouseEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import clsx from 'clsx';
import { Toaster } from 'sonner';
import { DeckBar, DeckHint, DeckProgress } from './DeckBar';
import { DeckOverlays } from './DeckOverlays';
import {
  resolveFeatures,
  type DeckFeatures,
  type DeckLanguage,
  type DeckSlide,
  type DeckUi,
} from './types';
import { useBodyFit, useStageScale, DECK_HEIGHT, DECK_WIDTH } from './useDeckLayout';
import { useDeckFullscreen, useOverlay } from './useDeckChrome';
import { useDeckHotkeys } from './useDeckHotkeys';
import { useDeckNavigation } from './useDeckNavigation';
import { useSwipe } from './useSwipe';
import { renderTitle } from './title';
import './deck.css';

type OverlayName = 'toc' | 'wall' | 'help';

export interface DeckProps {
  slides: DeckSlide[];
  ui: DeckUi;
  /** 定尺 = 1280×720 整体缩放；fluid = 铺满视口（内容自己响应式） */
  scaleMode?: 'fixed' | 'fluid';
  /** 视觉皮肤：card = 圆角卡片（默认）；loose = 满版无边框 */
  skin?: 'card' | 'loose';
  features?: DeckFeatures;
  languages?: DeckLanguage[];
  activeLanguage?: string;
  onLanguageChange?: (id: string) => void;
  hint?: string;
  /** 给内容层主题用的标识，渲染成 data-deck 属性 */
  deckId?: string;
  /** 舞台右上角之类的额外内容（比如「返回首页」链接） */
  corner?: ReactNode;
}

/**
 * 幻灯片引擎。
 *
 * 只负责「放什么、翻到哪、怎么翻」—— 版式与配色由内容层的 CSS 决定（见 deck.css 顶部的
 * 那一组 CSS 变量）。这样两个 deck 共用同一套交互，但长得完全不一样。
 */
export function Deck({
  slides,
  ui,
  scaleMode = 'fixed',
  skin = 'card',
  features: featureOverrides,
  languages,
  activeLanguage,
  onLanguageChange,
  hint,
  corner,
  deckId,
}: DeckProps) {
  const features = resolveFeatures(featureOverrides);
  const nav = useDeckNavigation(slides.length);
  const overlay = useOverlay<OverlayName>();
  const fullscreen = useDeckFullscreen();
  const reduceMotion = useReducedMotion();
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const [bodyEl, setBodyEl] = useState<HTMLDivElement | null>(null);

  const scale = useStageScale(stage, scaleMode);
  const slide = slides[nav.index];

  const bodyFit = useBodyFit(bodyEl, [bodyEl, nav.index, activeLanguage, scale, slide?.id]);

  useDeckHotkeys(nav, {
    toc: features.toc ? () => overlay.toggle('toc') : undefined,
    wall: features.wall ? () => overlay.toggle('wall') : undefined,
    help: features.help ? () => overlay.toggle('help') : undefined,
    fullscreen: features.fullscreen ? fullscreen.toggle : undefined,
    language:
      onLanguageChange && languages && languages.length > 1
        ? () => {
            const index = languages.findIndex((item) => item.id === activeLanguage);
            const next = languages[(index + 1) % languages.length];
            if (next) onLanguageChange(next.id);
          }
        : undefined,
    close: overlay.open ? overlay.close : undefined,
  });

  const bindSwipe = useSwipe(nav.next, nav.prev);

  // 极简 deck 的经典操作：点右半边下一页、点左半边上一页
  const handleStageClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!features.clickToAdvance) return;
    const target = event.target as HTMLElement;
    if (target.closest('a, button, pre, .deck-corner')) return;
    if (event.clientX > window.innerWidth / 2) nav.next();
    else nav.prev();
  };

  if (!slide) {
    return <div className="deck stage">没有可展示的幻灯片</div>;
  }

  const Slide = slide.Component;

  return (
    <div className={clsx('deck', `deck-skin-${skin}`)} data-scale={scaleMode} data-deck={deckId}>
      {features.progress && <DeckProgress current={nav.index} total={nav.total} />}

      <div className="deck-stage" ref={setStage} {...bindSwipe()} onClick={handleStageClick}>
        <div
          className="deck-box"
          style={
            scaleMode === 'fixed'
              ? { width: DECK_WIDTH, height: DECK_HEIGHT, transform: `scale(${scale})` }
              : undefined
          }
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.section
              key={`${slide.id}-${activeLanguage ?? 'x'}`}
              className={clsx('deck-slide', slide.cover && 'is-cover')}
              initial={reduceMotion ? false : { opacity: 0, y: 26, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -18, scale: 0.99 }}
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.36, ease: [0.22, 0.8, 0.3, 1] }
              }
            >
              {slide.eyebrow && <div className="deck-eyebrow">{slide.eyebrow}</div>}
              {slide.cover ? (
                <h1 className="deck-title">{renderTitle(slide.title)}</h1>
              ) : (
                <h2 className="deck-title">{renderTitle(slide.title)}</h2>
              )}
              <div
                className="deck-body"
                ref={setBodyEl}
                style={
                  bodyFit < 1
                    ? { transformOrigin: 'top center', transform: `scale(${bodyFit})` }
                    : undefined
                }
              >
                <Slide />
              </div>
            </motion.section>
          </AnimatePresence>
        </div>
      </div>

      {corner && <div className="deck-corner">{corner}</div>}

      {features.bar && (
        <DeckBar
          current={nav.index}
          total={nav.total}
          ui={ui}
          showDots={features.dots}
          showToc={features.toc}
          showWall={features.wall}
          showHelp={features.help}
          showFullscreen={features.fullscreen}
          languages={features.language ? languages : undefined}
          activeLanguage={activeLanguage}
          onGo={nav.go}
          onFirst={nav.first}
          onPrev={nav.prev}
          onNext={nav.next}
          onLast={nav.last}
          onToggleToc={() => overlay.toggle('toc')}
          onToggleWall={() => overlay.toggle('wall')}
          onToggleHelp={() => overlay.toggle('help')}
          onToggleFullscreen={fullscreen.toggle}
          onLanguage={onLanguageChange}
        />
      )}

      {hint && <DeckHint text={hint} />}

      <DeckOverlays
        ui={ui}
        slides={slides}
        current={nav.index}
        showToc={overlay.isOpen('toc')}
        showWall={overlay.isOpen('wall')}
        showHelp={overlay.isOpen('help')}
        onGo={nav.go}
        onClose={overlay.close}
      />

      <Toaster
        theme="dark"
        position="bottom-center"
        offset={78}
        toastOptions={{ className: 'deck-toast', duration: 1600 }}
      />
    </div>
  );
}
