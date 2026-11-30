import { Fragment } from 'react';

/**
 * 标题渲染：支持两种轻量标记，因为标题同时要当「展示文本」和「索引数据」用。
 *
 *   `别再传 **.pptx** 了`  → 中间那段用主题色
 *   `开始你的\n第一次提交`  → 换行（旧版用 <br> 做两行大标题）
 *
 * 为什么不直接写 JSX 标题：目录 / 目录墙 / document.title 需要的是纯文本，
 * 用标记串就够，解析器 20 行，两边都不别扭。
 */
export function renderTitle(title: string) {
  const withBreaks = title.split('\n');

  return withBreaks.map((line, lineIndex) => (
    <Fragment key={lineIndex}>
      {lineIndex > 0 && <br />}
      {line
        .split(/(\*\*[^*]+\*\*)/g)
        .filter(Boolean)
        .map((part, index) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <em key={index} className="deck-title-accent">
              {part.slice(2, -2)}
            </em>
          ) : (
            <Fragment key={index}>{part}</Fragment>
          ),
        )}
    </Fragment>
  ));
}

/** 去掉标记后的纯文本，给目录 / 目录墙 / document.title 用 */
export function plainTitle(title: string): string {
  return title.replace(/\*\*/g, '').replace(/\s*\n\s*/g, ' ');
}
