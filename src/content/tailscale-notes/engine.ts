/**
 * 由原页面 <script> 迁移而来：1280×720 舞台等比适配、逐页内容缩放、
 * 翻页、目录浮层、讲稿面板、全屏、代码复制、#页码 直达。
 *
 * mountDeck() 幂等：StrictMode 下 effect 会跑两次，靠 #deck 上的标记挡住第二次。
 */

const DESIGN_W = 1280;
const DESIGN_H = 720;

function pad(x: number): string {
  return (x < 10 ? '0' : '') + x;
}

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function mountDeck(): void {
  const slides = Array.from(document.querySelectorAll<HTMLElement>('.slide'));
  const deck = byId<HTMLElement>('deck');
  const wrap = byId<HTMLElement>('wrap');
  const vp = byId<HTMLElement>('viewport');
  if (!deck || !wrap || !vp || slides.length === 0) return;
  if (deck.dataset.engineReady === '1') return;
  deck.dataset.engineReady = '1';

  let idx = 0;
  const n = slides.length;
  const bar = byId<HTMLElement>('progressBar');
  const pageNo = byId<HTMLElement>('pageNo');
  const chapLabel = byId<HTMLElement>('chapLabel');
  const notesPanel = byId<HTMLElement>('notes');
  const ov = byId<HTMLElement>('overview');
  const ovGrid = byId<HTMLElement>('ovGrid');

  const fit = () => {
    const s = Math.max(Math.min(vp.clientWidth / DESIGN_W, vp.clientHeight / DESIGN_H), 0.2);
    deck.style.transform = `scale(${s})`;
    wrap.style.width = `${DESIGN_W * s}px`;
    wrap.style.height = `${DESIGN_H * s}px`;
    fitContent();
  };

  /** 逐页测量：内容超出可用高度时整体等比缩放，而不是裁切或压到相邻元素上 */
  const fitContent = () => {
    slides.forEach((slide) => {
      const hidden = !slide.classList.contains('active');
      if (hidden) slide.classList.add('measuring');
      const body = slide.querySelector<HTMLElement>('.slide-body');
      if (body) {
        body.style.transform = 'none';
        body.style.width = '';
        body.style.height = '';
        body.style.flex = '';
        body.style.overflow = 'hidden';
        const avail = body.clientHeight;
        const need = body.scrollHeight;
        if (need > avail + 2) {
          const k = Math.max(0.6, avail / need);
          body.style.height = `${need}px`;
          body.style.flex = '0 0 auto';
          body.style.transformOrigin = 'top left';
          body.style.transform = `scale(${k})`;
          body.style.width = `${100 / k}%`;
        }
        body.style.overflow = 'visible';
      }
      if (hidden) slide.classList.remove('measuring');
    });
  };

  const render = () => {
    slides.forEach((el, i) => el.classList.toggle('active', i === idx));
    const slide = slides[idx];
    if (!slide) return;
    if (pageNo) pageNo.textContent = `${pad(idx + 1)} / ${pad(n)}`;
    if (bar) bar.style.width = `${((idx + 1) / n) * 100}%`;
    if (chapLabel) chapLabel.textContent = slide.dataset.chapter ?? '';
    document.title = `${slide.dataset.title ?? ''} · Tailscale 讲稿`;
    const nt = slide.querySelector('.notes');
    const nTitle = byId<HTMLElement>('nTitle');
    const nBody = byId<HTMLElement>('nBody');
    if (nTitle) nTitle.textContent = `${pad(idx + 1)} · ${slide.dataset.title ?? ''}`;
    if (nBody) {
      nBody.innerHTML = nt ? nt.innerHTML : '<p class="muted">本页无讲稿。</p>';
    }
    if (ovGrid) {
      [...ovGrid.children].forEach((c, i) => c.classList.toggle('cur', i === idx));
    }
    if (history.replaceState) history.replaceState(null, '', `#${idx + 1}`);
    fitContent();
  };

  const go = (i: number) => {
    idx = Math.max(0, Math.min(n - 1, i));
    render();
  };

  const toggleOv = (force?: boolean) => {
    const on = typeof force === 'boolean' ? force : ov?.style.display !== 'flex';
    if (ov) ov.style.display = on ? 'flex' : 'none';
    byId<HTMLElement>('btnOv')?.classList.toggle('on', on);
  };

  const toggleNotes = (force?: boolean) => {
    const on = typeof force === 'boolean' ? force : !document.body.classList.contains('notes-on');
    document.body.classList.toggle('notes-on', on);
    if (notesPanel) notesPanel.style.display = on ? 'block' : 'none';
    byId<HTMLElement>('btnNotes')?.classList.toggle('on', on);
    window.setTimeout(fit, 0);
  };

  const toggleFs = () => {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        void document.documentElement.requestFullscreen();
      }
    } else if (document.exitFullscreen) {
      void document.exitFullscreen();
    }
  };

  // 目录
  if (ovGrid) {
    slides.forEach((el, i) => {
      const d = document.createElement('div');
      d.className = 'ov-item';
      d.innerHTML = `<span class="ov-n">${pad(i + 1)}</span><span>${el.dataset.title ?? ''}</span>`;
      d.addEventListener('click', () => {
        go(i);
        toggleOv(false);
      });
      ovGrid.appendChild(d);
    });
  }

  byId<HTMLElement>('btnOv')?.addEventListener('click', () => toggleOv());
  byId<HTMLElement>('btnNotes')?.addEventListener('click', () => toggleNotes());
  byId<HTMLElement>('btnFs')?.addEventListener('click', toggleFs);

  document.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') {
      e.preventDefault();
      go(idx + 1);
    } else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') {
      e.preventDefault();
      go(idx - 1);
    } else if (k === 'Home') go(0);
    else if (k === 'End') go(n - 1);
    else if (k === 's' || k === 'S') toggleNotes();
    else if (k === 'o' || k === 'O') toggleOv();
    else if (k === 'f' || k === 'F') toggleFs();
    else if (k === 'Escape') {
      toggleOv(false);
      toggleNotes(false);
    }
  });
  window.addEventListener('resize', fit);
  document.addEventListener('fullscreenchange', fit);

  // 代码复制
  document.querySelectorAll<HTMLElement>('.copy').forEach((b) => {
    b.addEventListener('click', () => {
      const code = b.closest('.code')?.querySelector('code');
      const text = code?.innerText ?? '';
      const done = () => {
        b.textContent = '已复制';
        window.setTimeout(() => {
          b.textContent = '复制';
        }, 1200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        void navigator.clipboard.writeText(text).then(done, () => {});
      } else {
        done();
      }
    });
  });

  // 支持 #页码 直达
  const h = parseInt((location.hash || '').replace('#', ''), 10);
  if (!isNaN(h) && h >= 1 && h <= n) idx = h - 1;

  fit();
  render();
  if (document.fonts?.ready) void document.fonts.ready.then(fitContent);
  window.addEventListener('load', fitContent);
}
