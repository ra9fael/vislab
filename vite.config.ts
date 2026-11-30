import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig } from 'vite';
import { mdxCodeBlockPlugin } from './build/mdx-code-blocks';
import { mdxPlugin } from './build/mdx-plugin';
import { validateContentPlugin } from './build/validate-content';
import { readReactEntries, ROOT } from './scripts/lib/entries.mjs';

/**
 * 多页应用（MPA）配置。
 *
 * 为什么不是 SPA：条目必须继续用「目录 URL」（./demos/<slug>/）访问，
 * 每条独立打包（首页不加载 Canvas 代码），而且每条要能单独产出单文件版。
 *
 * base 用相对路径 './'，保证站点挂在 / 或 /<repo>/ 下都能工作。
 *
 * npm run analyze → 额外产出 dist/stats.html（treemap，可看每个模块的 gzip 体积）
 */
const input: Record<string, string> = { main: resolve(ROOT, 'index.html') };
for (const entry of readReactEntries()) {
  input[`${entry.dir}/${entry.slug}/index`] = entry.entryPath;
}

export default defineConfig(({ mode }) => ({
  base: './',
  resolve: {
    alias: { '@': resolve(ROOT, 'src') },
  },
  plugins: [
    validateContentPlugin(),
    mdxCodeBlockPlugin(),
    mdxPlugin,
    react(),
    ...(mode === 'analyze'
      ? [visualizer({ filename: 'dist/stats.html', gzipSize: true, template: 'treemap' })]
      : []),
  ],
  build: {
    outDir: 'dist',
    target: 'es2022',
    sourcemap: false,
    reportCompressedSize: false,
    rollupOptions: { input },
  },
  server: {
    port: 5173,
  },
}));
