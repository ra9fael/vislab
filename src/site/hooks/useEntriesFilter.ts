import { matchSorter } from 'match-sorter';
import { parseAsString, useQueryState } from 'nuqs';
import { useMemo } from 'react';
import { visibleEntries, type Entry } from '../registry';

export type Kind = Entry['kind'];

export interface EntriesFilter {
  query: string;
  setQuery: (value: string) => void;
  tag: string | null;
  toggleTag: (value: string) => void;
  clearTag: () => void;
  /** 按分组切好的结果，顺序稳定 */
  groups: Record<Kind, Entry[]>;
  /** 全部标签（按出现次数降序，出现次数相同按字典序） */
  allTags: string[];
  total: number;
}

/**
 * 搜索 + 标签筛选。
 *
 * 状态放在 URL query（?q=&tag=）里而不是组件内 —— 旧版筛选结果无法分享，
 * 刷新就丢；现在任一组合都是一条可收藏的链接。
 */
export function useEntriesFilter(): EntriesFilter {
  const [query, setQuery] = useQueryState('q', parseAsString.withDefault(''));
  const [tag, setTag] = useQueryState('tag', parseAsString.withDefault(''));

  const allTags = useMemo(() => {
    // 按「首次出现」顺序，而不是按出现次数 —— 后者会在新增条目时让整排 chip 重新洗牌
    const seen = new Set<string>();
    for (const entry of visibleEntries) {
      for (const t of entry.tags) seen.add(t);
    }
    return [...seen];
  }, []);

  const filtered = useMemo(() => {
    const byKeyword = query.trim()
      ? matchSorter(visibleEntries, query.trim(), {
          keys: [
            { key: 'title', threshold: matchSorter.rankings.CONTAINS },
            'description',
            'tags',
            'slug',
          ],
        })
      : visibleEntries;

    return tag ? byKeyword.filter((entry) => entry.tags.includes(tag)) : byKeyword;
  }, [query, tag]);

  const groups: Record<Kind, Entry[]> = {
    demo: filtered.filter((entry) => entry.kind === 'demo'),
    tutorial: filtered.filter((entry) => entry.kind === 'tutorial'),
  };

  return {
    query,
    setQuery,
    tag: tag || null,
    toggleTag: (value: string) => void setTag(tag === value ? '' : value),
    clearTag: () => void setTag(''),
    groups,
    allTags,
    total: filtered.length,
  };
}
