interface HeroProps {
  total: number;
}

export function Hero({ total }: HeroProps) {
  return (
    <section className="hero">
      <div className="eyebrow">STATIC · ZERO RUNTIME DEPS · OPEN IN BROWSER</div>
      <h1>把交互稿变成一个链接</h1>
      <p>
        单文件 HTML 演示、浏览器幻灯片、可复现的技术教程。每个条目都是静态文件，
        <code>git push</code> 即上线，没有服务端、没有外部 CDN 依赖，构建产物零外部请求。
      </p>
      <div className="hero-meta">
        <span>
          共 <b>{total}</b> 个条目
        </span>
        <span>源码 TypeScript + Vite 构建</span>
      </div>
    </section>
  );
}
