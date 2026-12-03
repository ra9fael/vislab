import type { Entry } from '../registry';

interface IndexListProps {
  entries: Entry[];
  onClearFilters: () => void;
}

/**
 * 首页底部的索引：一行一条，列出全部非 hidden 条目。
 *
 * 为什么需要它：GitHub Pages 不做目录列表，光把 HTML 丢进 public/ 是「找不到」的。
 * 卡片墙负责好看，索引负责好找 —— surface=index 的条目也只会出现在这里。
 */
export function IndexList({ entries, onClearFilters }: IndexListProps) {
  return (
    <section id="index" className="group" aria-labelledby="index-title">
      <div className="group-head">
        <h2 id="index-title">索引</h2>
        <span className="count">{entries.length} 个条目</span>
      </div>

      {entries.length === 0 ? (
        <div className="empty">
          没有匹配的条目，换个关键词试试
          <button type="button" className="empty-reset" onClick={onClearFilters}>
            清除标签筛选
          </button>
        </div>
      ) : (
        <ol className="index-list">
          {entries.map((entry) => (
            <li className="index-row" key={`${entry.kind}-${entry.slug}`}>
              <a className="index-link" href={`./${entry.url}`}>
                <span className="index-kind">
                  {entry.kind === 'tutorial' ? '教程' : entry.kind === 'note' ? '笔记' : '演示'}
                </span>
                <span className="index-title">{entry.title}</span>
                <span className="index-date">{entry.date}</span>
              </a>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
