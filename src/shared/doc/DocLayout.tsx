import type { ReactNode } from 'react';
import './doc.css';

export interface TocItem {
  /** 与正文标题的 id 对应 */
  id: string;
  label: string;
}

interface DocLayoutProps {
  title: string;
  lead?: ReactNode;
  toc?: TocItem[];
  /** 返回首页的相对路径：教程在 /tutorials/<slug>/ 下，所以是 ../../ */
  homeHref?: string;
  kindLabel?: string;
  children: ReactNode;
}

/**
 * 长文 / 教程版式。正文由 MDX 提供，这里只负责骨架：
 * 面包屑、标题、导语、目录、正文容器。
 */
export function DocLayout({
  title,
  lead,
  toc,
  homeHref = '../../',
  kindLabel = '教程',
  children,
}: DocLayoutProps) {
  return (
    <div className="doc">
      <nav className="crumb">
        <a href={homeHref}>← Vis Lab 首页</a> / {kindLabel}
      </nav>

      <h1>{title}</h1>
      {lead && <p className="lead">{lead}</p>}

      {toc && toc.length > 0 && (
        <nav className="toc" aria-label="目录">
          <b>目录</b>
          {toc.map((item, index) => (
            <a key={item.id} href={`#${item.id}`}>
              {index + 1}. {item.label}
            </a>
          ))}
        </nav>
      )}

      <article>{children}</article>
    </div>
  );
}
