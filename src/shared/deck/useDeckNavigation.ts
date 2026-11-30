import { useCallback, useEffect, useState } from 'react';

/**
 * 页码状态：hash 深链 + localStorage 记忆。
 *
 * hash 用 `#12`（1 基），这样「发我第 23 页」就是发一个带 #23 的链接；
 * 手工改 hash 也能跳转（监听 hashchange）。
 */
const STORAGE_KEY = 'vislab.deck.page';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function readIndex(total: number): number {
  if (total <= 0) return 0;

  const fromHash = Number.parseInt((window.location.hash || '').replace('#', ''), 10);
  if (Number.isFinite(fromHash) && fromHash >= 1 && fromHash <= total) return fromHash - 1;

  try {
    const saved = Number.parseInt(localStorage.getItem(STORAGE_KEY) ?? '', 10);
    if (Number.isFinite(saved) && saved >= 0 && saved < total) return saved;
  } catch {
    // 隐私模式下 localStorage 会抛，忽略
  }
  return 0;
}

export interface DeckNavigation {
  index: number;
  total: number;
  go: (next: number) => void;
  next: () => void;
  prev: () => void;
  first: () => void;
  last: () => void;
  isFirst: boolean;
  isLast: boolean;
}

export function useDeckNavigation(total: number): DeckNavigation {
  const [index, setIndex] = useState(() => readIndex(total));

  const go = useCallback(
    (next: number) => setIndex(clamp(Math.round(next), 0, Math.max(0, total - 1))),
    [total],
  );

  // 写回 hash 与本地记忆；用 replaceState 避免污染后退栈（翻 33 页不该产生 33 条历史）
  useEffect(() => {
    try {
      history.replaceState(null, '', `#${index + 1}`);
      localStorage.setItem(STORAGE_KEY, String(index));
    } catch {
      // 忽略：无痕模式 / 沙箱里不影响翻页
    }
  }, [index]);

  // 手工改 hash（含浏览器前进后退）也能跳转
  useEffect(() => {
    const onHashChange = () => {
      const target = Number.parseInt((window.location.hash || '').replace('#', ''), 10);
      if (Number.isFinite(target) && target >= 1 && target <= total) setIndex(target - 1);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [total]);

  return {
    index,
    total,
    go,
    next: useCallback(() => go(index + 1), [go, index]),
    prev: useCallback(() => go(index - 1), [go, index]),
    first: useCallback(() => go(0), [go]),
    last: useCallback(() => go(total - 1), [go, total]),
    isFirst: index === 0,
    isLast: index === total - 1,
  };
}
