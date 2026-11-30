import type { TocItem } from '@/shared/doc/DocLayout';

export const lead =
  '在 Vis Lab 里新增一篇 MDX 教程，并发布到 GitHub Pages：从建目录到线上可访问，全程只需要动 src/content/ 下的一个目录。';

export const toc: TocItem[] = [
  { id: 's1', label: '5 步速通' },
  { id: 's2', label: '准备环境' },
  { id: 's3', label: '建目录' },
  { id: 's4', label: '写 meta.json' },
  { id: 's5', label: '写入口与正文' },
  { id: 's6', label: '放缩略图' },
  { id: 's7', label: '本地看效果' },
  { id: 's8', label: '正式体检' },
  { id: 's9', label: '预览真实部署形态' },
  { id: 's10', label: '发布' },
  { id: 's11', label: '单文件版' },
  { id: 's12', label: '删除教程时的注意事项' },
  { id: 's13', label: '其它内容形态' },
  { id: 's14', label: '一句话记住' },
];
