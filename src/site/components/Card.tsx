import type { Entry } from '../registry';

interface CardProps {
  entry: Entry;
}

export function Card({ entry }: CardProps) {
  const label = entry.kind === 'tutorial' ? 'TUTORIAL' : entry.kind === 'note' ? 'NOTE' : 'DEMO';

  return (
    <a className="card" href={`./${entry.url}`} data-kind={entry.kind}>
      <div className="thumb">
        {entry.previewUrl ? (
          <img
            src={entry.previewUrl}
            alt={`${entry.title} 预览图`}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="ph" aria-hidden="true">
            {entry.title.slice(0, 2)}
          </div>
        )}
      </div>
      <div className="card-body">
        <div className="card-kind">{label}</div>
        <h3>{entry.title}</h3>
        <p>{entry.description}</p>
        {entry.tags.length > 0 && (
          <div className="tags">
            {entry.tags.map((tag) => (
              <span className="tag" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="card-foot">
          <span>{entry.date}</span>
          <span className="go">打开 →</span>
        </div>
      </div>
    </a>
  );
}
