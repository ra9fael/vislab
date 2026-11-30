import mdx from '@mdx-js/rollup';
import rehypePrettyCode from 'rehype-pretty-code';
import remarkGfm from 'remark-gfm';

/**
 * MDX 管线（站点构建与单文件构建共用）。
 *
 * - GFM：表格、删除线、任务列表
 * - shiki：构建期高亮，产物里没有高亮运行时，也没有 CDN
 * - 不注入 provider：组件在 .mdx 里显式 import，依赖关系看得见
 */
export const mdxPlugin = {
  enforce: 'pre' as const,
  ...mdx({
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
