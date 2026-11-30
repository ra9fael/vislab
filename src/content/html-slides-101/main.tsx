import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Deck } from '@/shared/deck/Deck';
import type { DeckUi } from '@/shared/deck/types';
import { deckSlides } from './slides';
import '@/styles/tokens.css';
import '@/styles/base.css';
import './slides.css';

/**
 * 极简 deck：没有目录抽屉、没有语言切换，只有概览墙（O）、全屏（F）和点击左右半页翻页。
 * 它存在的意义就是演示「一个 HTML 文件也能当幻灯片」，所以版式尽量素。
 */
const ui: DeckUi = {
  groups: ['概览'],
  tocTitle: '目录',
  tocCount: `${deckSlides.length} 页`,
  wallTitle: '概览 · 点击跳转',
  wallTip: '点击卡片跳转 · O / Esc 关闭',
  helpTitle: '快捷键',
  hint: '',
  help: [
    ['← / →', '上一页 / 下一页'],
    ['空格 / PgDn', '下一页'],
    ['Home / End', '首页 / 末页'],
    ['O 或 G', '打开概览'],
    ['F', '全屏切换'],
    ['? / H', '显示本帮助'],
    ['Esc', '关闭浮层'],
  ],
  labels: {
    toc: '目录',
    first: '首页',
    prev: '上一页',
    next: '下一页',
    last: '末页',
    wall: '概览',
    help: '快捷键',
    fullscreen: '全屏',
    close: '关闭',
  },
};

const container = document.getElementById('root');
if (!container) throw new Error('找不到 #root 挂载点');

createRoot(container).render(
  <StrictMode>
    <Deck
      deckId="slides-101"
      slides={deckSlides}
      ui={ui}
      scaleMode="fluid"
      skin="loose"
      features={{ progress: true, wall: true, help: true, fullscreen: true, clickToAdvance: true }}
      corner={<a href="../../">← 返回首页</a>}
    />
  </StrictMode>,
);
