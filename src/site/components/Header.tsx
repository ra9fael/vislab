import { featuredEntry } from '../registry';

export function Header() {
  return (
    <header className="top">
      <div className="wrap top-inner">
        <a className="brand" href="./">
          <span className="mark" aria-hidden="true">
            V
          </span>
          <span className="brand-text">
            Vis<em>Lab</em>
          </span>
        </a>
        <nav className="nav" aria-label="主导航">
          <a href="#demos">演示</a>
          <a href="#tutorials">教程</a>
          <a href="#index">索引</a>
          {featuredEntry && <a href={`./${featuredEntry.url}`}>最新稿</a>}
        </nav>
      </div>
    </header>
  );
}
