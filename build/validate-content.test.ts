// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { validateContent } from './validate-content';
import { ROOT } from '../scripts/lib/entries.mjs';

/**
 * 这不是单元测试，而是把「仓库当前内容是否自洽」变成 CI 断言：
 * meta.json 字段、slug 唯一、缩略图存在、static 条目的 public 页面存在。
 * 以前这些问题只有上线后才会被发现（首页少一张卡 / 点进去 404）。
 */
describe('内容校验', () => {
  it('仓库内所有条目的 meta.json 都合法', () => {
    const problems = validateContent();
    expect(problems, JSON.stringify(problems, null, 2)).toEqual([]);
  });

  it('能定位到内容目录', () => {
    expect(ROOT).toMatch(/vislab[\\/]?$/);
  });
});
