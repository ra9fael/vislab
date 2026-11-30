import { useDrag } from '@use-gesture/react';

/**
 * 触摸/鼠标横向滑动翻页。
 *
 * 用 @use-gesture 而不是手写 touchstart/touchend：
 * 它同时处理鼠标拖拽、指针取消、阈值判定，而且不会和 slide 内的纵向滚动打架
 * （只认横向位移占优的手势）。
 */
export function useSwipe(onLeft: () => void, onRight: () => void, threshold = 45) {
  return useDrag(
    ({ down, movement: [mx], swipe: [sx], last, cancel }) => {
      if (!last || down) return;
      if (Math.abs(mx) < threshold && sx === 0) return;
      // 移动端浏览器会把横向拖拽当成回退手势，这里统一拦掉
      cancel?.();
      if (mx < 0 || sx > 0) onLeft();
      else if (mx > 0 || sx < 0) onRight();
    },
    { filterTaps: true, axis: 'x', pointer: { touch: true } },
  );
}
