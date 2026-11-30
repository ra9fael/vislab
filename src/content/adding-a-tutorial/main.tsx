import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/tokens.css';
import '@/styles/base.css';
import './article.css';
import { DocLayout } from '@/shared/doc/DocLayout';
import Article from './index.mdx';
import { lead, toc } from './content';
import meta from './meta.json';

const container = document.getElementById('root');
if (!container) throw new Error('找不到 #root 挂载点');

createRoot(container).render(
  <StrictMode>
    <DocLayout title={meta.title} lead={lead} toc={toc}>
      <Article />
    </DocLayout>
  </StrictMode>,
);
