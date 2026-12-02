import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { SlidesApp } from './SlidesApp';
import '@/shared/mini/theme.css';

const container = document.getElementById('root');
if (!container) throw new Error('找不到 #root 挂载点');

createRoot(container).render(
  <StrictMode>
    <SlidesApp />
  </StrictMode>,
);
