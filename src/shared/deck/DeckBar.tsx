import { ChevronLeft, ChevronRight, Maximize, Menu, CircleHelp } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { DeckLanguage, DeckUi } from './types';
import clsx from 'clsx';

interface DeckBarProps {
  current: number;
  total: number;
  ui: DeckUi;
  showDots: boolean;
  showToc: boolean;
  showWall: boolean;
  showHelp: boolean;
  showFullscreen: boolean;
  languages?: DeckLanguage[];
  activeLanguage?: string;
  onGo: (index: number) => void;
  onFirst: () => void;
  onPrev: () => void;
  onNext: () => void;
  onLast: () => void;
  onToggleToc: () => void;
  onToggleWall: () => void;
  onToggleHelp: () => void;
  onToggleFullscreen: () => void;
  onLanguage?: (id: string) => void;
}

/**
 * 底部控制条。按钮用图标（lucide）而非字符，避免不同字体下的「⛶ ‹ »」渲染差异。
 */
export function DeckBar({
  current,
  total,
  ui,
  showDots,
  showToc,
  showWall,
  showHelp,
  showFullscreen,
  languages,
  activeLanguage,
  onGo,
  onFirst,
  onPrev,
  onNext,
  onLast,
  onToggleToc,
  onToggleWall,
  onToggleHelp,
  onToggleFullscreen,
  onLanguage,
}: DeckBarProps) {
  const isFirst = current === 0;
  const isLast = current === total - 1;

  return (
    <div className="deck-bar">
      {showToc && (
        <button
          type="button"
          onClick={onToggleToc}
          title={ui.labels.toc}
          aria-label={ui.labels.toc}
        >
          <Menu size={14} aria-hidden="true" />
        </button>
      )}

      <span className="deck-sep" />

      <button
        type="button"
        onClick={onFirst}
        disabled={isFirst}
        title={ui.labels.first}
        aria-label={ui.labels.first}
      >
        <ChevronLeft size={15} aria-hidden="true" />
        <ChevronLeft size={15} aria-hidden="true" style={{ marginLeft: -7 }} />
      </button>
      <button
        type="button"
        onClick={onPrev}
        disabled={isFirst}
        title={ui.labels.prev}
        aria-label={ui.labels.prev}
      >
        <ChevronLeft size={17} aria-hidden="true" />
      </button>

      <button
        type="button"
        className="deck-pg"
        onClick={showWall ? onToggleWall : undefined}
        title={showWall ? ui.labels.wall : undefined}
      >
        {current + 1} / {total}
      </button>

      <button
        type="button"
        onClick={onNext}
        disabled={isLast}
        title={ui.labels.next}
        aria-label={ui.labels.next}
      >
        <ChevronRight size={17} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onLast}
        disabled={isLast}
        title={ui.labels.last}
        aria-label={ui.labels.last}
      >
        <ChevronRight size={15} aria-hidden="true" />
        <ChevronRight size={15} aria-hidden="true" style={{ marginLeft: -7 }} />
      </button>

      {showDots && (
        <>
          <span className="deck-sep" />
          <div className="deck-dots">
            {Array.from({ length: total }, (_, index) => (
              <i
                key={index}
                className={clsx(index === current && 'on')}
                onClick={() => onGo(index)}
                title={String(index + 1)}
              />
            ))}
          </div>
        </>
      )}

      {(languages && languages.length > 1) || showHelp || showFullscreen ? (
        <span className="deck-sep" />
      ) : null}

      {languages && languages.length > 1 && (
        <div className="deck-lang">
          {languages.map((language) => (
            <button
              key={language.id}
              type="button"
              className={clsx(activeLanguage === language.id && 'on')}
              onClick={() => onLanguage?.(language.id)}
              title={language.name}
            >
              {language.label}
            </button>
          ))}
        </div>
      )}

      {showHelp && (
        <button
          type="button"
          onClick={onToggleHelp}
          title={ui.labels.help}
          aria-label={ui.labels.help}
        >
          <CircleHelp size={15} aria-hidden="true" />
        </button>
      )}
      {showFullscreen && (
        <button
          type="button"
          onClick={onToggleFullscreen}
          title={ui.labels.fullscreen}
          aria-label={ui.labels.fullscreen}
        >
          <Maximize size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** 顶部进度条 */
export function DeckProgress({ current, total }: { current: number; total: number }) {
  const reduceMotion = useReducedMotion();
  const ratio = total > 0 ? (current + 1) / total : 0;

  return (
    <motion.div
      className="deck-progress"
      animate={{ width: `${ratio * 100}%` }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.35, ease: 'easeOut' }}
    />
  );
}

/** 左下角那行快捷键提示（何时显示由 deck 决定） */
export function DeckHint({ text }: { text: string }) {
  return <div className="deck-hint">{text}</div>;
}
