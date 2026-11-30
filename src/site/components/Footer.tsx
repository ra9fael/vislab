export function Footer() {
  return (
    <footer className="wrap foot">
      <span>Vis Lab · GitHub Pages 托管 · Vite 构建</span>
      <span>
        新增条目：建 <code>src/content/&lt;slug&gt;/</code> + 写 <code>meta.json</code> →{' '}
        <code>npm run gen</code>
      </span>
    </footer>
  );
}
