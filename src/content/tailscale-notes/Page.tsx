import { useEffect } from 'react';
import { Content } from './Content';
import { mountDeck } from './engine';

/** 原页面是整屏讲义：正文静态渲染，舞台适配与交互交给 mountDeck()。 */
export function Page() {
  useEffect(() => {
    mountDeck();
  }, []);

  return (
    <div className="page-root">
      <Content />
    </div>
  );
}
