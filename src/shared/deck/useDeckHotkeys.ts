import { useHotkeys } from 'react-hotkeys-hook';
import type { DeckNavigation } from './useDeckNavigation';

interface DeckActions {
  toc?: () => void;
  wall?: () => void;
  help?: () => void;
  fullscreen?: () => void;
  close?: () => void;
  language?: () => void;
}

/**
 * 键盘绑定集中在这里，两个 deck 共用一套。
 *
 * 注意 Space：react-hotkeys-hook 里空格要写成 `space`，并且必须 preventDefault，
 * 否则页面会滚动（定尺模式下滚动会直接毁掉版式）。
 */
export function useDeckHotkeys(nav: DeckNavigation, actions: DeckActions): void {
  const handle = (event: KeyboardEvent) => event.preventDefault();

  useHotkeys(['right', 'pagedown', 'space'], () => nav.next(), { preventDefault: true }, [nav]);
  useHotkeys(['left', 'pageup'], () => nav.prev(), { preventDefault: true }, [nav]);
  useHotkeys('home', () => nav.first(), { preventDefault: true }, [nav]);
  useHotkeys('end', () => nav.last(), { preventDefault: true }, [nav]);

  useHotkeys('esc', () => actions.close?.(), { enabled: Boolean(actions.close) }, [actions]);
  useHotkeys('t', () => actions.toc?.(), { enabled: Boolean(actions.toc) }, [actions]);
  useHotkeys(['g', 'o'], () => actions.wall?.(), { enabled: Boolean(actions.wall) }, [actions]);
  useHotkeys(['?', 'h'], () => actions.help?.(), { enabled: Boolean(actions.help) }, [actions]);
  useHotkeys('f', () => actions.fullscreen?.(), { enabled: Boolean(actions.fullscreen) }, [
    actions,
  ]);
  useHotkeys('l', () => actions.language?.(), { enabled: Boolean(actions.language) }, [actions]);

  // 兜底：任何形态的 Space 都别让它滚页面
  useHotkeys('space', handle, { preventDefault: true }, []);
}
