/**
 * Tailwind 只服务 mini-claude-code 两个条目（实验台 + 幻灯片）。
 * 站点其它页面继续用 src/styles 下的设计令牌和手写 CSS，因此这里刻意把
 * content 范围收窄到这两个目录，避免把全站的工具类都扫进来。
 *
 * @type {import('tailwindcss').Config}
 */
export default {
  content: [
    './src/content/mini-claude-code/**/*.{ts,tsx}',
    './src/content/mini-claude-code-slides/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
