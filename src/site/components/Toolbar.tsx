import { Search } from 'lucide-react';
import type { EntriesFilter } from '../hooks/useEntriesFilter';

interface ToolbarProps {
  filter: EntriesFilter;
}

export function Toolbar({ filter }: ToolbarProps) {
  const { query, setQuery, tag, toggleTag, clearTag, allTags } = filter;

  return (
    <section className="toolbar" aria-label="筛选">
      <label className="search-field">
        <Search size={14} aria-hidden="true" className="search-icon" />
        <input
          className="search"
          type="search"
          value={query}
          onChange={(event) => void setQuery(event.target.value)}
          placeholder="搜索标题、描述或标签…"
          autoComplete="off"
          aria-label="搜索条目"
        />
      </label>

      <div className="chips" role="group" aria-label="按标签筛选">
        <button type="button" className="chip" aria-pressed={tag === null} onClick={clearTag}>
          全部
        </button>
        {allTags.map((name) => (
          <button
            key={name}
            type="button"
            className="chip"
            aria-pressed={tag === name}
            onClick={() => toggleTag(name)}
          >
            {name}
          </button>
        ))}
      </div>
    </section>
  );
}
