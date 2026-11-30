export function PathNote() {
  return (
    <section className="note">
      <h3>路径约定</h3>
      <p>
        本站部署在 <code>/&lt;repo&gt;/</code> 子路径下，因此全站只用 <b>相对路径</b>：
        <code>./assets/x.css</code>、<code>../assets/x.png</code>。任何以 <code>/</code>{' '}
        开头的资源引用在本地预览正常、上线后必然 404 —— 构建脚本 <code>npm run check:paths</code>{' '}
        会扫描产物并在 CI 里拦下这类引用。每个条目用目录 URL（
        <code>./demos/&lt;slug&gt;/</code>）访问。
      </p>
    </section>
  );
}
