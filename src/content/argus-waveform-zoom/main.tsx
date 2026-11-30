import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ArgusApp } from './ArgusApp';
import '@/styles/tokens.css';
import '@/styles/base.css';
import './argus.css';

const container = document.getElementById('root');
if (!container) throw new Error('找不到 #root 挂载点');

createRoot(container).render(
  <StrictMode>
    <ArgusApp />
  </StrictMode>,
);
