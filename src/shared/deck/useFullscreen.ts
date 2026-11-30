import { useCallback, useEffect, useState } from 'react';

/**
 * 全屏切换。
 *
 * 注意：usehooks-ts v3 没有 useFullscreen（只有 useDocumentTitle / useScreen 之类），
 * 所以这 20 行自己写 —— 它足够小，也不值得为它再引一个包。
 */
export function useFullscreen(): { isFullscreen: boolean; toggle: () => Promise<void> } {
  const [isFullscreen, setIsFullscreen] = useState(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement),
  );

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggle = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // 被浏览器策略拒绝（非用户手势、iframe 未授权）时静默失败，不影响翻页
    }
  }, []);

  return { isFullscreen, toggle };
}
