import { useEffect } from 'react';
import { Content } from './Content';
import { mountDeck } from './engine';

/** 原页面是整屏 PPT：正文静态渲染，交互交给 mountDeck()。 */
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
