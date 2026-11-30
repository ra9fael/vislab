/**
 * Vite 的 `?url` 导入返回字符串；MDX 文件默认导出一个 React 组件。
 * 这些声明让 TS 认识这些非 JS 模块。
 */

declare module '*.mdx' {
  import type { ComponentType } from 'react';
  const MDXComponent: ComponentType<Record<string, unknown>>;
  export default MDXComponent;
}

declare module '*.css';
declare module '*.png' {
  const src: string;
  export default src;
}
