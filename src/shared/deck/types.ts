import type { ComponentType } from 'react';

/** 每张 slide 在 MDX 里用 `export const meta = {...}` 声明（见 shared/deck/README.md） */
export interface SlideMeta {
  /** 顶部小字，同时也是目录墙卡片底部的「步骤」标签 */
  eyebrow: string;
  /** 标题，目录 / 目录墙 / 步骤条都用它 */
  title: string;
  /** 封面页：居中布局、更大的标题 */
  cover?: boolean;
}

/** MDX 模块的形状：默认导出是组件，另带一份 meta */
export interface SlideModule {
  default: ComponentType<Record<string, unknown>>;
  meta: SlideMeta;
}

export interface DeckSlide extends SlideMeta {
  /** 文件 slug，用于 key（切语言时保持不变，动画才不会错乱） */
  id: string;
  /** 所属分组序号，对应 DeckUi.groups 的下标 */
  group: number;
  Component: ComponentType<Record<string, unknown>>;
}

/** 语言切换项；只有多语言 deck 才传 */
export interface DeckLanguage {
  id: string;
  /** 按钮上的短标签，如「中」/「EN」 */
  label: string;
  /** 按钮 title */
  name: string;
}

/** deck 外壳的全部文案，由内容层按当前语言解析好后传进来 */
export interface DeckUi {
  groups: string[];
  tocTitle: string;
  tocCount: string;
  wallTitle: string;
  wallTip: string;
  helpTitle: string;
  hint: string;
  /** [按键, 说明] */
  help: Array<[string, string]>;
  labels: {
    toc: string;
    first: string;
    prev: string;
    next: string;
    last: string;
    wall: string;
    help: string;
    fullscreen: string;
    close: string;
  };
}

export interface DeckFeatures {
  toc?: boolean;
  wall?: boolean;
  help?: boolean;
  dots?: boolean;
  progress?: boolean;
  fullscreen?: boolean;
  language?: boolean;
  /** 底部控制条整体开关（slides-101 这种极简 deck 会关掉） */
  bar?: boolean;
  /** 点右半页下一页 / 左半页上一页 */
  clickToAdvance?: boolean;
}

/** 默认值；内容层用 features 覆盖 */
export const DEFAULT_FEATURES: Required<DeckFeatures> = {
  toc: false,
  wall: false,
  help: false,
  dots: false,
  progress: true,
  fullscreen: true,
  language: false,
  bar: true,
  clickToAdvance: false,
};

/** 合并默认值。手写这个而不是直接展开，是为了让返回类型是「全必填」的 */
export function resolveFeatures(overrides: DeckFeatures = {}): Required<DeckFeatures> {
  return {
    toc: overrides.toc ?? DEFAULT_FEATURES.toc,
    wall: overrides.wall ?? DEFAULT_FEATURES.wall,
    help: overrides.help ?? DEFAULT_FEATURES.help,
    dots: overrides.dots ?? DEFAULT_FEATURES.dots,
    progress: overrides.progress ?? DEFAULT_FEATURES.progress,
    fullscreen: overrides.fullscreen ?? DEFAULT_FEATURES.fullscreen,
    language: overrides.language ?? DEFAULT_FEATURES.language,
    bar: overrides.bar ?? DEFAULT_FEATURES.bar,
    clickToAdvance: overrides.clickToAdvance ?? DEFAULT_FEATURES.clickToAdvance,
  };
}
