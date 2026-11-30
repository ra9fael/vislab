import { X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import clsx from 'clsx';
import type { DeckSlide, DeckUi } from './types';
import { plainTitle } from './title';

/**
 * 浮层动画参数集中在这里：目录抽屉从左滑入，墙/帮助从中间浮起，
 * 时长统一 0.25s，用户开了 reduced-motion 就全部直切。
 */
function overlayMotion(reduceMotion: boolean | null) {
  const spring = reduceMotion
    ? { duration: 0 }
    : { duration: 0.25, ease: [0.22, 0.8, 0.3, 1] as const };
  return {
    drawer: {
      initial: { x: '-102%' },
      animate: { x: 0 },
      exit: { x: '-102%' },
      transition: spring,
    },
    pop: {
      initial: { opacity: 0, scale: 0.97, y: -10 },
      animate: { opacity: 1, scale: 1, y: 0 },
      exit: { opacity: 0, scale: 0.97, y: -10 },
      transition: spring,
    },
    scrim: {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: spring,
    },
  };
}

interface DeckOverlaysProps {
  ui: DeckUi;
  slides: DeckSlide[];
  current: number;
  showToc: boolean;
  showWall: boolean;
  showHelp: boolean;
  onGo: (index: number) => void;
  onClose: () => void;
}

export function DeckOverlays({
  ui,
  slides,
  current,
  showToc,
  showWall,
  showHelp,
  onGo,
  onClose,
}: DeckOverlaysProps) {
  const reduceMotion = useReducedMotion();
  const m = overlayMotion(reduceMotion);
  const anyOpen = showToc || showWall || showHelp;

  // 按分组号聚合，目录与目录墙共用同一份分组数据
  const grouped: Array<{ group: number; slides: Array<{ index: number; slide: DeckSlide }> }> = [];
  slides.forEach((slide, index) => {
    const last = grouped[grouped.length - 1];
    if (last && last.group === slide.group) last.slides.push({ index, slide });
    else grouped.push({ group: slide.group, slides: [{ index, slide }] });
  });

  return (
    <>
      <AnimatePresence>
        {anyOpen && (
          <motion.div
            key="scrim"
            className="deck-scrim"
            {...m.scrim}
            onClick={onClose}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showToc && (
          <motion.aside
            key="toc"
            className="deck-toc"
            {...m.drawer}
            role="dialog"
            aria-label={ui.tocTitle}
          >
            <div className="deck-toc-head">
              <div>
                <h3>{ui.tocTitle}</h3>
                <span>{ui.tocCount}</span>
              </div>
              <button type="button" onClick={onClose} aria-label={ui.labels.close}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="deck-toc-list">
              {grouped.map(({ group, slides: items }) => (
                <div key={group}>
                  <div className="deck-toc-group">{ui.groups[group] ?? `#${group}`}</div>
                  {items.map(({ index, slide }) => (
                    <button
                      key={slide.id}
                      type="button"
                      className={clsx('deck-toc-item', index === current && 'on')}
                      onClick={() => {
                        onGo(index);
                        onClose();
                      }}
                    >
                      <b>{String(index + 1).padStart(2, '0')}</b>
                      <span>{plainTitle(slide.title)}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showWall && (
          <motion.div
            key="wall"
            className="deck-pop deck-wall"
            {...m.pop}
            role="dialog"
            aria-label={ui.wallTitle}
          >
            <button
              type="button"
              className="deck-pop-close"
              onClick={onClose}
              aria-label={ui.labels.close}
            >
              <X size={16} aria-hidden="true" />
            </button>
            <div className="deck-wall-head">
              <h3>{ui.wallTitle}</h3>
              <span className="deck-tip">{ui.wallTip}</span>
            </div>
            <div className="deck-wall-scroll">
              {grouped.map(({ group, slides: items }) => (
                <div key={group}>
                  <div className="deck-wall-group">{ui.groups[group] ?? `#${group}`}</div>
                  <div className="deck-wall-grid">
                    {items.map(({ index, slide }) => (
                      <button
                        key={slide.id}
                        type="button"
                        className={clsx('deck-wall-card', index === current && 'on')}
                        onClick={() => {
                          onGo(index);
                          onClose();
                        }}
                      >
                        <span className="deck-wall-bar" aria-hidden="true" />
                        <span className="deck-wall-no">{String(index + 1).padStart(2, '0')}</span>
                        <span className="deck-wall-title">{plainTitle(slide.title)}</span>
                        <span className="deck-wall-step">{slide.eyebrow}</span>
                        <span className="deck-wall-go">→</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showHelp && (
          <motion.div
            key="help"
            className="deck-pop deck-help"
            {...m.pop}
            role="dialog"
            aria-label={ui.helpTitle}
          >
            <button
              type="button"
              className="deck-pop-close"
              onClick={onClose}
              aria-label={ui.labels.close}
            >
              <X size={16} aria-hidden="true" />
            </button>
            <h3>{ui.helpTitle}</h3>
            <div className="deck-kv">
              {ui.help.map(([key, label]) => (
                <div key={key} className="deck-kv-row">
                  <kbd>{key}</kbd>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
