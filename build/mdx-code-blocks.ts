import { codeToHtml } from 'shiki';
import type { Plugin } from 'vite';

/**
 * 在 MDX 编译之前，把 `<pre data-lang="X">{JSON}</pre>` 换成 `<CodeBlock html={…} />`。
 *
 * 为什么不在 rehype 里做：MDX 把 JSX 保留为 `mdxJsxFlowElement`，不是 hast 的 `element`，
 * rehype 插件遍历不到；而围栏代码块只能放在 MDX 顶层，这个 deck 的代码块大量嵌在卡片里。
 * 所以在源码层面重写最省事，作者写的内容依然是可读的 `data-lang` + 原文。
 */
const THEME = 'github-dark-default';

const PRE_PATTERN =
  /<pre\b([^>]*?)data-lang="([\w-]+)"([^>]*?)>\s*\{("(?:[^"\\]|\\.)*")\}\s*<\/pre>/g;

export function mdxCodeBlockPlugin(): Plugin {
  return {
    name: 'vislab:mdx-code-blocks',
    enforce: 'pre',
    async transform(code, id) {
      if (!id.endsWith('.mdx') || !code.includes('data-lang')) return null;

      const matches = [...code.matchAll(PRE_PATTERN)];
      if (!matches.length) return null;

      // String.replace 的回调不能是 async，所以先并发算好再拼
      const replacements = await Promise.all(
        matches.map(async (match) => {
          const lang = match[2] ?? 'text';
          const raw = JSON.parse(match[4] ?? '""') as string;
          const html = await codeToHtml(raw, {
            lang,
            theme: THEME,
            structure: 'inline',
          });
          return `<CodeBlock lang="${lang}" html={${JSON.stringify(html)}} />`;
        }),
      );

      let output = '';
      let cursor = 0;
      matches.forEach((match, index) => {
        const start = match.index ?? 0;
        output += code.slice(cursor, start) + replacements[index];
        cursor = start + match[0].length;
      });
      output += code.slice(cursor);

      return { code: output, map: null };
    },
  };
}
