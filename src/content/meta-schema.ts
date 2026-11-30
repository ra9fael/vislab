import { z } from 'zod';

/**
 * 内容条目元数据的 schema。
 *
 * ★ 只在构建期使用（build/validate-content.ts），不进入浏览器包 ——
 *   zod 完整 schema 约 91 KB gzip，为一个卡片墙付这个钱不值得。
 *   所以这里只 `export type`，应用侧全部用 import type 引用。
 */
export const metaSchema = z
  .object({
    /** demo 进「交互演示」组，tutorial 进「教程与笔记」组；同时决定公开 URL 前缀 */
    kind: z.enum(['demo', 'tutorial']),
    /** 公开 URL 的最后一段；省略时用目录名 */
    slug: z
      .string()
      .min(1)
      .regex(/^[a-z0-9][a-z0-9-]*$/, 'slug 只能是小写字母、数字和连字符')
      .optional(),
    title: z.string().min(1, 'title 不能为空'),
    description: z.string().default(''),
    tags: z.array(z.string().min(1)).default([]),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'date 必须是 YYYY-MM-DD')
      // 用 UTC 往返比对，挡掉 2026-11-31 这种 JS 会自动进位的日期
      .refine((value) => {
        const parsed = new Date(`${value}T00:00:00Z`);
        return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
      }, 'date 不是合法日期'),
    /** 同目录下的缩略图文件名，省略则首页显示文字占位 */
    preview: z.string().optional(),
    featured: z.boolean().default(false),
    /** static = 过渡期仍由 public/ 下的旧单文件 HTML 提供 */
    renderer: z.enum(['react', 'static']).default('react'),
    hidden: z.boolean().default(false),
    lang: z.string().default('zh-CN'),
    /** React 条目的源码入口，默认 main.tsx */
    entry: z.string().default('main.tsx'),
  })
  .strict();

export type Meta = z.infer<typeof metaSchema>;

/** 应用侧使用的条目视图（元数据 + 推导出来的 URL 字段） */
export interface Entry extends Meta {
  slug: string;
  dir: 'demos' | 'tutorials';
  url: string;
  previewUrl?: string;
}
