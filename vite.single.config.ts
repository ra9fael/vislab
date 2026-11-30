import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { mdxCodeBlockPlugin } from './build/mdx-code-blocks';
import { mdxPlugin } from './build/mdx-plugin';
import { validateContentPlugin } from './build/validate-content';
import { ROOT } from './scripts/lib/entries.mjs';

/**
 * 单文件构建配置：一次只处理一个条目（vite-plugin-singlefile 要求单入口，
 * 且 inlineDynamicImports 与代码分割互斥），由 scripts/build-single.mjs 循环调用。
 *
 *   SINGLE_ENTRY=demos/foo/index.html   ← 相对仓库根的 HTML 入口
 *   SINGLE_OUTDIR=.single-tmp/foo        ← 中间输出目录
 */
const entry = process.env.SINGLE_ENTRY;
const outDir = process.env.SINGLE_OUTDIR ?? '.single-tmp/out';

if (!entry) {
  throw new Error('SINGLE_ENTRY 未设置。请通过 scripts/build-single.mjs 调用本配置。');
}

/** 在产物头部留一条来源标记，避免有人把 dist/single 里的文件当源码手改 */
function bannerPlugin(slug: string): Plugin {
  return {
    name: 'vislab:singlefile-banner',
    enforce: 'post',
    transformIndexHtml(html) {
      const note = `<!-- 构建产物：源码见 src/content/${slug}/ · 单文件版，请勿手改 -->`;
      // 入口壳首行是 gen-shells 的标记，doctype 不一定在位置 0，所以只替换第一处 doctype
      return html.replace(/<!doctype html>/i, (m) => `${note}\n${m}`);
    },
  };
}

const slug = entry.replace(/\\/g, '/').split('/').slice(-2, -1)[0] ?? 'entry';

export default defineConfig({
  base: './',
  resolve: {
    alias: { '@': resolve(ROOT, 'src') },
  },
  plugins: [
    validateContentPlugin(),
    mdxCodeBlockPlugin(),
    mdxPlugin,
    react(),
    viteSingleFile({ removeViteModuleLoader: true }),
    bannerPlugin(slug),
  ],
  build: {
    outDir: resolve(ROOT, outDir),
    emptyOutDir: true,
    target: 'es2022',
    cssCodeSplit: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    reportCompressedSize: false,
    sourcemap: false,
    rollupOptions: {
      input: resolve(ROOT, entry),
      output: { inlineDynamicImports: true },
    },
  },
});
