// 一次性体积探针：量每个依赖被真正 import 后带来的 gzip 增量。
// 用法：node scripts/oneoff/measure-deps.mjs
import { gzipSync } from 'node:zlib';
import * as esbuild from 'esbuild';

const cases = {
  'react + dom': `import { createRoot } from 'react-dom/client'; export const x = createRoot;`,
  '+ motion': `import { motion } from 'motion/react'; export const x = motion;`,
  '+ lucide-react (1 icon)': `import { Search } from 'lucide-react'; export const x = Search;`,
  '+ nuqs (react adapter)': `import { NuqsAdapter } from 'nuqs/adapters/react'; export const x = NuqsAdapter;`,
  '+ zod (object schema)': `import { z } from 'zod'; export const x = z.object({ a: z.string() });`,
  '+ match-sorter': `import { matchSorter } from 'match-sorter'; export const x = matchSorter;`,
  '+ clsx': `import clsx from 'clsx'; export const x = clsx;`,
  '+ i18next + react-i18next': `import i18n from 'i18next'; import { useTranslation } from 'react-i18next'; export const x = [i18n, useTranslation];`,
  '+ sonner': `import { Toaster } from 'sonner'; export const x = Toaster;`,
  '+ react-hotkeys-hook': `import { useHotkeys } from 'react-hotkeys-hook'; export const x = useHotkeys;`,
  '+ @use-gesture/react': `import { useDrag } from '@use-gesture/react'; export const x = useDrag;`,
  '+ usehooks-ts': `import { useResizeObserver } from 'usehooks-ts'; export const x = useResizeObserver;`,
};

const rows = [];
for (const [name, contents] of Object.entries(cases)) {
  const result = await esbuild.build({
    stdin: { contents, loader: 'ts', resolveDir: process.cwd() },
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
    write: false,
    logLevel: 'error',
  });
  const buf = result.outputFiles[0].contents;
  rows.push({ name, raw: buf.length / 1024, gz: gzipSync(buf).length / 1024 });
}

const base = rows[0].gz;
console.log(
  '模块'.padEnd(30),
  'raw KB'.padStart(9),
  'gzip KB'.padStart(9),
  '增量 gzip'.padStart(11),
);
for (const r of rows) {
  const delta = r.name === rows[0].name ? '—' : (r.gz - base).toFixed(1);
  console.log(
    r.name.padEnd(30),
    r.raw.toFixed(1).padStart(9),
    r.gz.toFixed(1).padStart(9),
    String(delta).padStart(11),
  );
}
