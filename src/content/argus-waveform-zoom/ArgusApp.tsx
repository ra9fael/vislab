import { useEffect, useRef, useState } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';
import { toast, Toaster } from 'sonner';
import {
  Activity,
  Clock,
  Folder,
  List,
  Lock,
  Menu,
  Minus,
  Power,
  Square,
  SquareTerminal,
  Wifi,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { ArgusEngine, RANGE_PRESETS, type ArgusUi } from './engine';
import { DAY, HOUR } from './data';

/**
 * Argus 页面外壳：React 负责窗口 chrome / 状态栏 / 指标卡的渲染，
 * 波形与交互状态由 ArgusEngine 持有（Canvas 60fps 重绘不适合走 React 渲染）。
 */

const RANGE_LABELS: Record<number, string> = {
  [HOUR]: '1 小时',
  [6 * HOUR]: '6 小时',
  [DAY]: '1 天',
  [7 * DAY]: '7 天',
};

const INITIAL_UI: ArgusUi = {
  status: {
    start: '—',
    end: '—',
    span: '—',
    timebase: '—',
    samples: '—',
    zoom: '—',
    cursor: '—',
    delta: null,
    depth: 0,
  },
  metrics: [],
};

export function ArgusApp() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArgusEngine | null>(null);

  const [ui, setUi] = useState<ArgusUi>(INITIAL_UI);
  const [locked, setLocked] = useState(false);
  const [activeRange, setActiveRange] = useState<number | null>(HOUR);
  const [maximized, setMaximized] = useState(false);
  const [folded, setFolded] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ArgusEngine(canvas, {
      onUi: setUi,
      onToast: (message) => toast(message),
      onLockChange: setLocked,
      onRangeChange: setActiveRange,
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useHotkeys(
    ['shift+equal', 'equal'],
    () => engineRef.current?.zoomStep(true),
    { preventDefault: true },
    [],
  );
  useHotkeys(['minus'], () => engineRef.current?.zoomStep(false), { preventDefault: true }, []);
  useHotkeys(['left'], () => engineRef.current?.panStep(-1), { preventDefault: true }, []);
  useHotkeys(['right'], () => engineRef.current?.panStep(1), { preventDefault: true }, []);
  useHotkeys(['backspace'], () => engineRef.current?.popZoom(), { preventDefault: true }, []);
  useHotkeys(['f'], () => engineRef.current?.fitAll(), { preventDefault: true }, []);
  useHotkeys(['0'], () => engineRef.current?.reset(), { preventDefault: true }, []);
  useHotkeys(['esc'], () => engineRef.current?.clearCursors(), { preventDefault: true }, []);

  const status = ui.status;

  return (
    <div className="argus-page">
      <div className={clsx('window', maximized && 'maximized')}>
        <div className="titlebar">
          <div className="brand">
            <div className="brand-mark">A</div>
            <div className="brand-name">Argus</div>
          </div>
          <div className={clsx('ranges', activeRange === null && 'is-custom')}>
            {RANGE_PRESETS.map((span) => (
              <button
                key={span}
                className={clsx('range-btn', activeRange === span && 'active')}
                onClick={() => engineRef.current?.setPreset(span)}
              >
                {RANGE_LABELS[span]}
              </button>
            ))}
          </div>
          <div className="spacer" />
          <button className="run-btn" onClick={() => engineRef.current?.reseed()}>
            <SquareTerminal size={15} />
            <span>运行新任务</span>
          </button>
          <button
            className={clsx('icon-btn', locked && 'on')}
            title="锁定 / 解锁视图"
            aria-pressed={locked}
            onClick={() => engineRef.current?.toggleLock()}
          >
            <Lock size={15} />
          </button>
          <div className="win-dots">
            <button
              className={clsx('icon-btn', folded && 'on')}
              title="折叠 / 展开"
              onClick={() => setFolded((value) => !value)}
            >
              <Minus size={15} />
            </button>
            <button
              className={clsx('icon-btn', maximized && 'on')}
              title="最大化 / 还原"
              onClick={() => setMaximized((value) => !value)}
            >
              <Square size={15} />
            </button>
            <button
              className="icon-btn"
              title="关闭"
              onClick={() => toast('交互演示稿不会真的关闭 🙂')}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="body" style={folded ? { display: 'none' } : undefined}>
          <div className="rail">
            <button className="icon-btn" title="菜单">
              <Menu size={17} />
            </button>
            <button className="icon-btn" title="列表">
              <List size={17} />
            </button>
            <button className="icon-btn active" title="波形">
              <Activity size={17} />
            </button>
            <button className="icon-btn" title="文件">
              <Folder size={17} />
            </button>
            <div className="rail-sep" />
            <button className="icon-btn" title="电源">
              <Power size={17} />
            </button>
            <button className="icon-btn" title="网络">
              <Wifi size={17} />
            </button>
            <button className="icon-btn" title="时钟">
              <Clock size={17} />
            </button>
          </div>

          <div className="metrics">
            {ui.metrics.map((metric) => (
              <div className="metric" key={metric.key}>
                <div className="metric-head">
                  <span className="dot" style={{ background: metric.color }} />
                  {metric.name}
                </div>
                <div className="metric-val">{metric.value}</div>
                <div className="metric-sub">{metric.sub}</div>
              </div>
            ))}
          </div>

          <div className="plot-wrap">
            <canvas ref={canvasRef} className="argus-canvas" />
          </div>
        </div>

        {folded && <div className="folded">监控面板已折叠 · 点击右上角「还原」展开</div>}

        <div className="statusbar">
          <div className="stat">
            <span className="k">视窗</span>
            <b>
              {status.start} → {status.end}
            </b>
            {' · 跨度 '}
            <b>{status.span}</b>
          </div>
          <div className="stat-sep" />
          <div className="stat">
            <span className="k">时基</span>
            <b>{status.timebase}</b>
          </div>
          <div className="stat-sep" />
          <div className="stat">
            <span className="k">可见采样</span>
            <b>{status.samples}</b> 点 / 通道
          </div>
          <div className="stat-sep" />
          <div className="stat">
            <span className="k">缩放</span>
            <b>{status.zoom}</b>
          </div>
          <div className="stat-sep" />
          <div className="stat">
            <span className="k">游标读数</span>
            <b>{status.cursor}</b>
            {status.delta && ` · Δ ${status.delta}`}
          </div>
          <div className="stat-sep" />
          <div className="stat">
            <span className="k">缩放层级</span>
            <b>{status.depth}</b> 级
            {status.depth > 0 && (
              <>
                {' · '}
                <b>Backspace</b> 退回
              </>
            )}
          </div>
          <div className="hint">
            <kbd>滚轮</kbd>以光标为锚点缩放 · <b>波形上方平移条</b>整条可拖（两端 <kbd>«</kbd>{' '}
            <kbd>»</kbd> 步进）· 波形区<kbd>拖拽</kbd>平移 · <kbd>Shift + 拖拽</kbd>框选放大 ·{' '}
            <kbd>双击</kbd>适应全部 · <kbd>单击</kbd>放置游标 A · <kbd>右键</kbd>放置游标 B（显示
            Δt） · <kbd>+</kbd>
            <kbd>−</kbd>缩放 <kbd>←</kbd>
            <kbd>→</kbd>平移 <kbd>Backspace</kbd>逐级退回 <kbd>F</kbd>全览 <kbd>0</kbd>复位{' '}
            <kbd>Esc</kbd>清除游标 ·
            底部总览条：窄视窗下点/拖=定位跳转，宽视窗下可抓框平移或拖两端调跨度
          </div>
        </div>
      </div>

      <Toaster theme="light" position="bottom-center" toastOptions={{ duration: 1900 }} />
    </div>
  );
}
