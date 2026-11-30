/**
 * 构建期高亮好的代码块。
 *
 * 为什么需要这个组件：MDX 里嵌在 JSX 中的 `<pre data-lang>` 不是 hast `element`，
 * rehype 插件看不到它，所以高亮改在 MDX 编译之前由 Vite transform 完成（见
 * build/mdx-code-blocks.ts）。产物里没有高亮运行时，只有已经上色的 span。
 */
interface CodeBlockProps {
  /** shiki 生成的内部 HTML（构建期注入） */
  html: string;
  /** 原始语言，仅用于 data 属性与调试 */
  lang?: string;
  className?: string;
}

export function CodeBlock({ html, lang, className }: CodeBlockProps) {
  return (
    <pre className={['code', 'shiki', className].filter(Boolean).join(' ')} data-lang={lang}>
      <code dangerouslySetInnerHTML={{ __html: html }} />
    </pre>
  );
}
