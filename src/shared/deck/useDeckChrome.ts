import { useCallback, useEffect, useState } from 'react';
import { useFullscreen } from './useFullscreen';

/** 全屏切换。抽出来只是为了 Deck 里少一行 async 处理。 */
export function useDeckFullscreen(): { isFullscreen: boolean; toggle: () => void } {
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen();
  const toggle = useCallback(() => {
    void toggleFullscreen();
  }, [toggleFullscreen]);
  return { isFullscreen, toggle };
}

/** 浮层是否打开；Esc 由 useDeckHotkeys 统一处理，这里只存状态。 */
export function useOverlay<T extends string>(initial: T | null = null) {
  const [open, setOpen] = useState<T | null>(initial);

  const show = useCallback((name: T) => setOpen(name), []);
  const close = useCallback(() => setOpen(null), []);
  const toggle = useCallback((name: T) => setOpen((cur) => (cur === name ? null : name)), []);

  useEffect(() => {
    if (!open) return;
    // 浮层打开时锁住背景滚动（定尺模式下尤其重要）
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return { open, show, close, toggle, isOpen: (name: T) => open === name };
}
