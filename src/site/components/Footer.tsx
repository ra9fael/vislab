export function Footer() {
  return (
    <footer className="wrap foot">
      <span>Vis Lab · GitHub Pages 托管 · Vite 构建</span>
      <span className="foot-visitor">
        累计访客 <output id="vercount_value_site_uv">—</output>
        <span>（按浏览器 Cookie 去重）</span>
        <a href="https://vercount.one/" target="_blank" rel="noreferrer">
          Vercount
        </a>
      </span>
      <span>
        新增条目：建 <code>src/content/&lt;slug&gt;/</code> + 写 <code>meta.json</code> →{' '}
        <code>npm run gen</code>
      </span>
    </footer>
  );
}
