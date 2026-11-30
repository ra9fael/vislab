import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { DeckUi } from '@/shared/deck/types';

/**
 * deck 外壳的双语文案。
 *
 * 分工：**幻灯片正文**由 zh/ 与 en/ 两套 MDX 提供（内容级 i18n），
 * **外壳文案**（目录、帮助、按钮 title）放这里走 i18next。两边不要混。
 */
export const LANGUAGES = [
  { id: 'zh', label: '中', name: '切换为中文' },
  { id: 'en', label: 'EN', name: 'Switch to English' },
] as const;

const zh = {
  groups: [
    '开始',
    '步骤 1 · 确认能做',
    '步骤 2 · 准备仓库',
    '步骤 3 · 生成清单',
    '步骤 4 · 核对产物',
    '步骤 5 · 沙盒测试',
    '步骤 6 · 提交 PR',
    '附录',
  ],
  tocTitle: '目录',
  tocCount: '{{total}} 页 · 6 个步骤',
  wallTitle: '目录墙',
  wallTip: '点击卡片跳转 · Esc 关闭',
  helpTitle: '快捷键',
  hint: '← → 翻页 · T 目录 · G 目录墙 · L 语言 · F 全屏 · ? 帮助',
  help: [
    ['← / →', '上一页 / 下一页'],
    ['空格 / PgDn', '下一页'],
    ['PgUp', '上一页'],
    ['Home / End', '首页 / 末页'],
    ['T', '打开或关闭目录'],
    ['L', '切换中英文'],
    ['G 或点击页码', '打开目录墙，点选任意页'],
    ['F', '全屏切换'],
    ['? / H', '显示本帮助'],
    ['Esc', '关闭浮层'],
  ],
  labels: {
    toc: '目录 (T)',
    first: '首页 (Home)',
    prev: '上一页 (←)',
    next: '下一页 (→)',
    last: '末页 (End)',
    wall: '打开目录墙',
    help: '快捷键 (?)',
    fullscreen: '全屏 (F)',
    close: '关闭',
  },
  docTitle: '如何向 winget-pkgs 贡献新软件包',
  switched: '已切换为中文',
};

const en: typeof zh = {
  groups: [
    'Getting Started',
    'Step 1 · Eligibility',
    'Step 2 · Prepare Repo',
    'Step 3 · Generate',
    'Step 4 · Review YAML',
    'Step 5 · Sandbox Test',
    'Step 6 · Open PR',
    'Appendix',
  ],
  tocTitle: 'Contents',
  tocCount: '{{total}} slides · 6 steps',
  wallTitle: 'Slide Wall',
  wallTip: 'Click a card to jump · Esc to close',
  helpTitle: 'Keyboard Shortcuts',
  hint: '← → navigate · T contents · G wall · L language · F fullscreen · ? help',
  help: [
    ['← / →', 'Previous / next slide'],
    ['Space / PgDn', 'Next slide'],
    ['PgUp', 'Previous slide'],
    ['Home / End', 'First / last slide'],
    ['T', 'Toggle contents'],
    ['L', 'Toggle 中文 / English'],
    ['G or click page no.', 'Open the slide wall'],
    ['F', 'Toggle fullscreen'],
    ['? / H', 'Show this help'],
    ['Esc', 'Close overlays'],
  ],
  labels: {
    toc: 'Contents (T)',
    first: 'First (Home)',
    prev: 'Previous (←)',
    next: 'Next (→)',
    last: 'Last (End)',
    wall: 'Open the slide wall',
    help: 'Shortcuts (?)',
    fullscreen: 'Fullscreen (F)',
    close: 'Close',
  },
  docTitle: 'Contributing a Package to winget-pkgs',
  switched: 'Switched to English',
};

void i18n.use(initReactI18next).init({
  resources: {
    zh: { translation: zh },
    en: { translation: en },
  },
  lng: 'zh',
  fallbackLng: 'zh',
  interpolation: { escapeValue: false },
});

export default i18n;

/** 按当前语言组出 Deck 需要的文案对象（不改文案结构，只换语言） */
export function buildDeckUi(lang: 'zh' | 'en', total: number): DeckUi {
  const source = lang === 'en' ? en : zh;
  return {
    groups: source.groups,
    tocTitle: source.tocTitle,
    tocCount: source.tocCount.replace('{{total}}', String(total)),
    wallTitle: source.wallTitle,
    wallTip: source.wallTip,
    helpTitle: source.helpTitle,
    hint: source.hint,
    help: source.help as Array<[string, string]>,
    labels: source.labels,
  };
}

export function docTitleFor(lang: 'zh' | 'en'): string {
  return (lang === 'en' ? en : zh).docTitle;
}

export function switchedToast(lang: 'zh' | 'en'): string {
  return (lang === 'en' ? en : zh).switched;
}
