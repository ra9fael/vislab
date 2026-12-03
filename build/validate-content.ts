import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { metaSchema } from '../src/content/meta-schema';
import { CONTENT_DIR, ROOT } from '../scripts/lib/entries.mjs';

interface Problem {
  file: string;
  message: string;
}

/**
 * 构建期内容校验。跑在 dev 与 build 两条路径上：
 * 字段写错、slug 撞车、缩略图丢失 → 立刻红，而不是上线后发现首页少一张卡。
 *
 * 这也是 zod 唯一被使用的地方 —— 它不进浏览器包。
 */
export function validateContent(): Problem[] {
  const problems: Problem[] = [];
  const seenUrl = new Map<string, string>();

  if (!existsSync(CONTENT_DIR)) return problems;

  for (const dirent of readdirSync(CONTENT_DIR, { withFileTypes: true })) {
    if (!dirent.isDirectory()) continue;
    const dirSlug = dirent.name;
    const metaPath = join(CONTENT_DIR, dirSlug, 'meta.json');
    const label = `src/content/${dirSlug}/meta.json`;

    if (!existsSync(metaPath)) {
      problems.push({ file: label, message: '缺少 meta.json' });
      continue;
    }

    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(metaPath, 'utf8'));
    } catch (error) {
      problems.push({ file: label, message: `JSON 解析失败：${(error as Error).message}` });
      continue;
    }

    const parsed = metaSchema.safeParse(raw);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        problems.push({
          file: label,
          message: `${issue.path.join('.') || '(root)'}: ${issue.message}`,
        });
      }
      continue;
    }

    const meta = parsed.data;
    const slug = meta.slug ?? dirSlug;
    const dir = meta.kind === 'tutorial' ? 'tutorials' : meta.kind === 'note' ? 'notes' : 'demos';
    const url = `${dir}/${slug}/`;

    const duplicate = seenUrl.get(url);
    if (duplicate) {
      problems.push({ file: label, message: `URL 与 ${duplicate} 冲突：${url}` });
    }
    seenUrl.set(url, label);

    if (meta.preview && !existsSync(join(CONTENT_DIR, dirSlug, meta.preview))) {
      problems.push({ file: label, message: `找不到缩略图 ${meta.preview}` });
    }

    if (meta.renderer === 'react' && !existsSync(join(CONTENT_DIR, dirSlug, meta.entry))) {
      problems.push({ file: label, message: `renderer=react 但找不到入口 ${meta.entry}` });
    }

    if (meta.renderer === 'static') {
      const staticPath = join(ROOT, 'public', dir, slug, 'index.html');
      if (!existsSync(staticPath)) {
        problems.push({
          file: label,
          message: `renderer=static 但 public/${dir}/${slug}/index.html 不存在`,
        });
      }
    }
  }

  return problems;
}

function report(problems: Problem[]) {
  if (!problems.length) return;
  const lines = problems.map((p) => `  ${p.file}\n    ${p.message}`).join('\n');
  throw new Error(`内容校验失败（${problems.length} 处）：\n${lines}`);
}

export function validateContentPlugin(): Plugin {
  return {
    name: 'vislab:validate-content',
    buildStart() {
      report(validateContent());
    },
    configureServer() {
      report(validateContent());
    },
  };
}
