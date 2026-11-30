import type { CSSProperties } from 'react';
import { Card } from './Card';
import type { Kind } from '../hooks/useEntriesFilter';
import type { Entry } from '../registry';

interface CardWallProps {
  id: string;
  title: string;
  unit: string;
  kind: Kind;
  entries: Entry[];
  onClearFilters: () => void;
}

/**
 * 卡片墙。
 *
 * 入场动画刻意用 CSS（.card-item 的 animation-delay 按 --i 递增），
 * 而不是引入 motion：独立打包实测 motion 约 50 KB gzip，为一次 stagger 付这个钱不值。
 * motion 留给真正需要编排的交互稿和幻灯片（那里动画是功能，不是装饰）。
 */
export function CardWall({ id, title, unit, kind, entries, onClearFilters }: CardWallProps) {
  return (
    <section id={id} className="group">
      <div className="group-head">
        <h2>{title}</h2>
        <span className="count">
          {entries.length} {unit}
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="grid">
          <div className="empty">
            没有匹配的条目，换个关键词试试
            <button type="button" className="empty-reset" onClick={onClearFilters}>
              清除标签筛选
            </button>
          </div>
        </div>
      ) : (
        <div className="grid">
          {entries.map((entry, index) => (
            <div
              key={`${kind}-${entry.slug}`}
              className="card-item"
              style={{ '--i': index } as CSSProperties}
            >
              <Card entry={entry} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
