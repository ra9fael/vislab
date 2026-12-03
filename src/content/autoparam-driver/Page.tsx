import { Content } from './Content';

/** 原页面是 <body> 里直接放一个 .wrap；这里用 .page-root 承接原来 body 的样式 */
export function Page() {
  return (
    <div className="page-root">
      <Content />
    </div>
  );
}
