import { useLayoutEffect, useState } from 'react';

/** 定尺模式的设计稿尺寸（16:9） */
export const DECK_WIDTH = 1280;
export const DECK_HEIGHT = 720;

/**
 * 定尺模式下的整体缩放：让 1280×720 的舞台始终完整落在视口里。
 *
 * 固定设计稿 + 整体缩放，而不是响应式重排 —— 幻灯片的价值在于「版式不会因为你演示的
 * 屏幕不同而变形」，字号、间距、一屏信息量都得稳定。
 */
export function useStageScale(stage: HTMLElement | null, mode: 'fixed' | 'fluid'): number {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    if (mode === 'fluid' || !stage) return;

    const update = () => {
      const padding = 46;
      const next = Math.min(
        (stage.clientWidth - padding) / DECK_WIDTH,
        (stage.clientHeight - padding) / DECK_HEIGHT,
      );
      setScale(Math.max(0.15, next));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [mode, stage]);

  return scale;
}

/**
 * 单页自适应：内容比可用高度高时，把整块正文等比缩小（最多缩到 75%）。
 *
 * 为什么不用滚动条：演示时没人会去滚一页 slide。缩小字号虽然不理想，但保住了
 * 「一屏讲完」这个前提；缩到 75% 还不够，说明这一页该拆了。
 *
 * 返回缩放比例（1 = 不缩放），由调用方作为内联样式应用 —— 这里只读 DOM 尺寸，
 * 不直接改元素样式，既避免副作用，也保证测量值永远是未缩放的布局尺寸
 * （CSS transform 不参与布局计算，所以反复测量不会越缩越小）。
 */
export function useBodyFit(body: HTMLElement | null, deps: readonly unknown[]): number {
  const [ratio, setRatio] = useState(1);

  useLayoutEffect(() => {
    if (!body) return;

    const measure = () => {
      const available = body.clientHeight;
      const needed = body.scrollHeight;
      const next = available > 0 && needed > available + 1 ? Math.max(0.75, available / needed) : 1;
      setRatio(Number(next.toFixed(4)));
    };

    measure();
    // 字体加载完成后行高会变，需要重算一次
    document.fonts?.ready.then(measure).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 调用方用 deps 显式控制重算时机
  }, deps);

  return ratio;
}
