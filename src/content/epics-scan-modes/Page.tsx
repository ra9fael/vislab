import { Content } from './Content';

/** 原页面的 <body> 里直接是一个 .wrap，用 .page-root 承接原 body 的样式 */
export function Page() {
  return (
    <div className="page-root">
      <Content />
    </div>
  );
}
