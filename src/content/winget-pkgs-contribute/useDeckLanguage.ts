import { useCallback, useEffect, useState } from 'react';
import type { DeckSlide } from '@/shared/deck/types';

type Lang = 'zh' | 'en';

const STORAGE_KEY = 'vislab.winget.lang';

function readLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {
    // 隐私模式下忽略
  }
  return 'zh';
}

/**
 * 双语幻灯片的内容树。
 *
 * 中文是首屏必需（默认语言、占多数），所以同步 import；英文按需动态 import，
 * 首次切到 EN 时才下载那一个 chunk —— 不切语言的人一个字节都不付。
 */
export function useDeckLanguage() {
  const [lang, setLang] = useState<Lang>('zh');
  const [slides, setSlides] = useState<DeckSlide[] | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const initial = readLang();
      const module = initial === 'en' ? await import('./slides/en') : await import('./slides/zh');
      if (cancelled) return;
      setSlides(module.default);
      setLang(initial);
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const change = useCallback(async (next: Lang) => {
    const module = next === 'en' ? await import('./slides/en') : await import('./slides/zh');
    setSlides(module.default);
    setLang(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 忽略
    }
  }, []);

  return { lang, slides, change };
}
