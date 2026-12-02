import mdx from '@mdx-js/rollup';
import rehypePrettyCode from 'rehype-pretty-code';
import remarkGfm from 'remark-gfm';

/**
 * MDX 管线（站点构建与单文件构建共用）。
 *
 * - GFM：表格、删除线、任务列表
 * - shiki：构建期高亮，产物里没有高亮运行时，也没有 CDN。两条入口都支持：
 *     1. ``` 围栏块（rehype-pretty-code，只能放在 MDX 顶层）
 *     2. `<pre data-lang="bash">{…}</pre>`（rehypeShikiPre，可以嵌在任意 JSX 里）
 * - 不注入 provider：组件在 .mdx 里显式 import，依赖关系看得见
 *
 * ★ include 必须显式收窄到 .mdx：@mdx-js/rollup 默认把 .md 也当 MDX，
 *   而且判断前会丢掉 ?raw 查询串，导致 `import x from './a.md?raw'`
 *   被编译成一个 React 组件而不是字符串。
 */
export const mdxPlugin = {
  enforce: 'pre' as const,
  ...mdx({
    include: /\.mdx$/,
    remarkPlugins: [remarkGfm],
    rehypePlugins: [
      [
        rehypePrettyCode,
        {
          theme: 'github-dark-default',
          keepBackground: false,
          defaultLang: { block: 'text', inline: 'text' },
        },
      ],
    ],
  }),
};
