import type { TocItem } from '@/shared/doc/DocLayout';

/**
 * 页面级文案与目录。标题来自 meta.json（首页索引与 <title> 共用一份），
 * 导语和目录只在本页用，所以留在源码里而不是塞进 meta。
 *
 * 目录 id 与 index.mdx 里 <h2 id="…"> 一一对应 —— 显式声明，
 * 不依赖中文标题自动 slug 化（那玩意一改标题就断链）。
 */
export const lead =
  '把可视化演示、幻灯片和教程放进一个专门的仓库，用 https://username.github.io/<repo>/ 在线访问。这篇把会咬人的坑一次说清。';

export const toc: TocItem[] = [
  { id: 's1', label: '用户站点 vs 项目站点' },
  { id: 's2', label: '相对路径是唯一铁律' },
  { id: 's3', label: '三种内容的真实待遇' },
  { id: 's4', label: '发布源怎么选' },
  { id: 's5', label: '目录结构' },
  { id: 's6', label: '配额与用途红线' },
  { id: 's7', label: '最短上线路径' },
];
