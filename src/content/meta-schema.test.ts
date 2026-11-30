import { describe, expect, it } from 'vitest';
import { metaSchema } from './meta-schema';

const valid = {
  kind: 'demo' as const,
  title: '示例',
  date: '2026-11-12',
};

describe('metaSchema', () => {
  it('接受最小合法输入并补齐缺省值', () => {
    const parsed = metaSchema.parse(valid);
    expect(parsed).toMatchObject({
      kind: 'demo',
      title: '示例',
      description: '',
      tags: [],
      featured: false,
      renderer: 'react',
      surface: 'card',
      lang: 'zh-CN',
      entry: 'main.tsx',
    });
  });

  it('只接受 card / index / hidden 三种曝光档位', () => {
    expect(metaSchema.safeParse({ ...valid, surface: 'index' }).success).toBe(true);
    expect(metaSchema.safeParse({ ...valid, surface: 'hidden' }).success).toBe(true);
    expect(metaSchema.safeParse({ ...valid, surface: 'listed' }).success).toBe(false);
    expect(metaSchema.safeParse({ ...valid, hidden: true }).success).toBe(false);
  });

  it('拒绝非法日期', () => {
    expect(metaSchema.safeParse({ ...valid, date: '2026-11-31' }).success).toBe(false);
    expect(metaSchema.safeParse({ ...valid, date: '2026/11/12' }).success).toBe(false);
  });

  it('拒绝大写或带空格的 slug', () => {
    expect(metaSchema.safeParse({ ...valid, slug: 'Foo' }).success).toBe(false);
    expect(metaSchema.safeParse({ ...valid, slug: 'foo bar' }).success).toBe(false);
    expect(metaSchema.safeParse({ ...valid, slug: 'foo-bar-2' }).success).toBe(true);
  });

  it('拒绝未知字段，防止 meta.json 里出现拼错的键', () => {
    expect(metaSchema.safeParse({ ...valid, featuerd: true }).success).toBe(false);
  });

  it('拒绝未知 kind', () => {
    expect(metaSchema.safeParse({ ...valid, kind: 'slide' }).success).toBe(false);
  });
});
