import {
  BS,
  DATA_END,
  DATA_START,
  DAY,
  HOUR,
  MIN,
  MIN_SPAN,
  N,
  SEC,
  STEP,
  TOTAL_SPAN,
  generate,
  type SeriesData,
} from './data';
import { clamp, fmtClock, fmtDate, fmtSpan, niceStep } from './format';

/**
 * Argus 波形引擎：所有缩放/平移/游标状态都在这里，绘制用单块 Canvas。
 *
 * 为什么是自绘而不是图表库：这个页面的核心不是「画折线」，而是交互模型 ——
 * 上方平移条（整条命中）、总览定位器（窄视窗降级为跳转）、Zoom Stack、
 * 双游标 Δt、5 通道共用时间轴。图表库能省掉的只有网格/坐标轴那几十行，
 * 却会带来 5 个同步实例 + 一层覆盖画布，反而更难保住行为（见 docs/architecture.md）。
 */

const ANIM_MS = 190;

export interface MetricUi {
  key: string;
  name: string;
  color: string;
  value: string;
  sub: string;
}

export interface StatusUi {
  start: string;
  end: string;
  span: string;
  timebase: string;
  samples: string;
  zoom: string;
  cursor: string;
  delta: string | null;
  depth: number;
}

export interface ArgusUi {
  status: StatusUi;
  metrics: MetricUi[];
}

export interface ArgusCallbacks {
  onUi: (ui: ArgusUi) => void;
  onToast: (message: string) => void;
  onLockChange: (locked: boolean) => void;
  /** null 表示当前跨度是自定义的（不在预设按钮上） */
  onRangeChange: (span: number | null) => void;
}

type DragType = 'pan' | 'panbar' | 'box' | 'overview-pan' | 'overview-jump' | 'edge-l' | 'edge-r';

interface DragState {
  type: DragType;
  x0: number;
  y0: number;
  button: number;
  startS: number;
  startE: number;
  moved: boolean;
  grab: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Layout {
  L: number;
  R: number;
  plotW: number;
  panBarY: number;
  panBarH: number;
  panBarBottom: number;
  stepW: number;
  barL: number;
  barR: number;
  barW: number;
  top: number;
  panelH: number;
  gap: number;
  panelsBottom: number;
  axisY: number;
  bubbleY: number;
  ovY: number;
  ovH: number;
  ovBottom: number;
}

const RANGE_PRESETS = [HOUR, 6 * HOUR, DAY, 7 * DAY];

function hexA(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export class ArgusEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly callbacks: ArgusCallbacks;

  private dataset: SeriesData[] = generate(0);
  private seed = 0;

  private W = 0;
  private H = 0;
  private DPR = 1;
  private LAY: Layout = {
    L: 8,
    R: 0,
    plotW: 0,
    panBarY: 6,
    panBarH: 30,
    panBarBottom: 36,
    stepW: 26,
    barL: 0,
    barR: 0,
    barW: 0,
    top: 44,
    panelH: 86,
    gap: 12,
    panelsBottom: 0,
    axisY: 0,
    bubbleY: 0,
    ovY: 0,
    ovH: 28,
    ovBottom: 0,
  };

  private view = { s: DATA_END - HOUR, e: DATA_END };
  private target = { s: DATA_END - HOUR, e: DATA_END };
  private animating = false;
  private animFrom = { s: this.view.s, e: this.view.e };
  private animTo = { s: this.view.s, e: this.view.e };
  private animT0 = 0;
  private needDraw = true;
  private raf = 0;

  private locked = false;
  private hoverX: number | null = null;
  private hoverY: number | null = null;
  private cursorA: number | null = null;
  private cursorB: number | null = null;
  private drag: DragState | null = null;
  private boxSel: { x0: number; x1: number } | null = null;
  private activeRange: number | null = HOUR;
  private zoomStack: { s: number; e: number }[] = [];
  private lastPush = 0;
  private panOffset = 0;

  private readonly resizeObserver: ResizeObserver;

  constructor(canvas: HTMLCanvasElement, callbacks: ArgusCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D 上下文不可用');
    this.ctx = ctx;
    this.callbacks = callbacks;

    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    this.canvas.addEventListener('mouseleave', this.onMouseLeave);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    this.canvas.addEventListener('dblclick', this.onDoubleClick);
    window.addEventListener('mousemove', this.onWindowMouseMove);
    window.addEventListener('mouseup', this.onWindowMouseUp);
    window.addEventListener('resize', this.onWindowResize);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);

    this.resize();
    this.setRange(this.view.s, this.view.e, false);
    this.syncRange();
    this.loop();
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    this.canvas.removeEventListener('mouseleave', this.onMouseLeave);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    this.canvas.removeEventListener('dblclick', this.onDoubleClick);
    window.removeEventListener('mousemove', this.onWindowMouseMove);
    window.removeEventListener('mouseup', this.onWindowMouseUp);
    window.removeEventListener('resize', this.onWindowResize);
  }

  /* ------------------------------------------------------------------ */
  /* 对外动作：按钮 / 快捷键 / React 壳调用                                */
  /* ------------------------------------------------------------------ */

  isLocked(): boolean {
    return this.locked;
  }

  toggleLock(): void {
    this.locked = !this.locked;
    this.callbacks.onLockChange(this.locked);
    this.callbacks.onToast(this.locked ? '视图已锁定，缩放与平移暂不可用' : '视图已解锁');
  }

  setPreset(span: number): void {
    this.activeRange = span;
    this.syncRange();
    this.setSpan(span);
    this.locked = false;
    this.callbacks.onLockChange(false);
  }

  fitAll(): void {
    this.setRange(DATA_START, DATA_END, true, { clearStack: true });
    this.markCustom();
  }

  reset(): void {
    this.setRange(DATA_END - HOUR, DATA_END, true, { clearStack: true });
    this.activeRange = HOUR;
    this.markCustom(true);
  }

  /** 重新采集：换种子、重置视图，游标清空 */
  reseed(): void {
    this.seed += 1;
    this.dataset = generate(this.seed);
    this.reset();
    this.cursorA = null;
    this.cursorB = null;
    this.needDraw = true;
    this.callbacks.onToast('已重新采集 7 天 / 5 通道数据');
  }

  zoomStep(inward: boolean): void {
    const ratio = inward ? 0.7 : 1 / 0.7;
    this.zoomAt((this.view.s + this.view.e) / 2, ratio, true, inward);
  }

  panStep(direction: -1 | 1): void {
    this.panBy(direction * (this.view.e - this.view.s) * 0.2);
  }

  popZoom(): void {
    if (!this.zoomStack.length) {
      this.fitAll();
      return;
    }
    const parent = this.zoomStack.pop()!;
    this.setRange(parent.s, parent.e, true, { noStack: true });
    this.markCustom();
    this.callbacks.onToast(`退回上一级 · 还剩 ${this.zoomStack.length} 级`);
  }

  clearCursors(): void {
    this.cursorA = null;
    this.cursorB = null;
    this.boxSel = null;
    this.needDraw = true;
  }

  /* ------------------------------------------------------------------ */
  /* 视图操作（缩放逻辑核心）                                             */
  /* ------------------------------------------------------------------ */

  private pushZoom(significant: boolean, force: boolean): void {
    if (!significant) return;
    const now = performance.now();
    // 连续滚轮 400ms 内合并为一级，避免栈被单格滚动刷爆
    if (!force && now - this.lastPush < 400) return;
    const top = this.zoomStack[this.zoomStack.length - 1];
    if (!top || Math.abs(top.s - this.view.s) > 1 || Math.abs(top.e - this.view.e) > 1) {
      this.zoomStack.push({ s: this.view.s, e: this.view.e });
      if (this.zoomStack.length > 64) this.zoomStack.shift();
      this.lastPush = now;
    }
  }

  /** opts: { noStack, forceStack, clearStack } */
  private setRange(
    start: number,
    end: number,
    animate = true,
    opts: { noStack?: boolean; forceStack?: boolean; clearStack?: boolean } = {},
  ): void {
    const oldSpan = this.view.e - this.view.s;
    const span = clamp(end - start, MIN_SPAN, TOTAL_SPAN);
    const s = clamp(start, DATA_START, DATA_END - span);
    const e = s + span;

    if (opts.clearStack) this.zoomStack = [];
    else if (!opts.noStack) this.pushZoom(span < oldSpan * 0.98, Boolean(opts.forceStack));

    if (animate) {
      this.target.s = s;
      this.target.e = e;
      this.animFrom = { s: this.view.s, e: this.view.e };
      this.animTo = { s, e };
      this.animT0 = performance.now();
      this.animating = true;
    } else {
      this.view.s = this.target.s = s;
      this.view.e = this.target.e = e;
      this.animating = false;
    }
    this.needDraw = true;
    this.emitUi();
  }

  private zoomAt(anchorTime: number, ratio: number, animate = true, force = false): void {
    if (this.locked) return;
    const span = this.view.e - this.view.s;
    const newSpan = clamp(span * ratio, MIN_SPAN, TOTAL_SPAN);
    const r = clamp((anchorTime - this.view.s) / span, 0, 1);
    const ns = clamp(anchorTime - r * newSpan, DATA_START, DATA_END - newSpan);
    this.setRange(ns, ns + newSpan, animate, { forceStack: force && ratio < 1 });
    this.markCustom();
  }

  private panBy(ms: number): void {
    if (this.locked) return;
    const span = this.view.e - this.view.s;
    const s = clamp(this.view.s + ms, DATA_START, DATA_END - span);
    this.view.s = this.target.s = s;
    this.view.e = this.target.e = s + span;
    this.animating = false;
    this.needDraw = true;
    this.emitUi();
    this.markCustom();
  }

  private setSpan(ms: number, anchor?: number): void {
    const a = anchor === undefined ? (this.view.s + this.view.e) / 2 : anchor;
    const span = clamp(ms, MIN_SPAN, TOTAL_SPAN);
    const r = (a - this.view.s) / (this.view.e - this.view.s);
    this.setRange(a - r * span, a - r * span + span, true, {
      forceStack: span < this.view.e - this.view.s,
    });
  }

  private markCustom(force = false): void {
    if (force) {
      this.syncRange();
      return;
    }
    if (this.activeRange !== null) {
      this.activeRange = null;
      this.syncRange();
    }
  }

  private syncRange(): void {
    this.callbacks.onRangeChange(this.activeRange);
  }

  /* ------------------------------------------------------------------ */
  /* 数据查询：块金字塔 + 逐点                                            */
  /* ------------------------------------------------------------------ */

  private bucketStats(
    s: SeriesData,
    ia: number,
    ib: number,
  ): { mn: number; mx: number; avg: number } {
    let mn = Infinity;
    let mx = -Infinity;
    let sum = 0;
    let count = 0;
    let i = ia;
    const blk = s.blk;
    while (i <= ib) {
      if (i % BS === 0 && i + BS - 1 <= ib) {
        const b = i / BS;
        if (blk.mn[b]! < mn) mn = blk.mn[b]!;
        if (blk.mx[b]! > mx) mx = blk.mx[b]!;
        sum += blk.sum[b]! * BS;
        count += BS;
        i += BS;
      } else {
        const v = s.data[i]!;
        if (v < mn) mn = v;
        if (v > mx) mx = v;
        sum += v;
        count++;
        i++;
      }
    }
    if (!count) {
      const fallback = s.data[ia] ?? 0;
      return { mn: fallback, mx: fallback, avg: fallback };
    }
    return { mn, mx, avg: sum / count };
  }

  private buildPoints(s: SeriesData):
    | { type: 'line'; pts: [number, number][]; count: number }
    | {
        type: 'env';
        upper: [number, number][];
        lower: [number, number][];
        mid: [number, number][];
        count: number;
      } {
    const span = this.view.e - this.view.s;
    const f0 = (this.view.s - DATA_START) / STEP;
    const f1 = (this.view.e - DATA_START) / STEP;
    const i0 = Math.max(0, Math.floor(f0));
    const i1 = Math.min(N - 1, Math.ceil(f1));
    const { L, plotW } = this.LAY;
    const xAt = (i: number) => L + ((DATA_START + i * STEP - this.view.s) / span) * plotW;
    const cols = Math.max(1, Math.floor(plotW));

    if (i1 - i0 + 1 <= cols * 1.4) {
      const pts: [number, number][] = [];
      for (let i = i0; i <= i1; i++) pts.push([xAt(i), s.data[i]!]);
      return { type: 'line', pts, count: i1 - i0 + 1 };
    }

    const upper: [number, number][] = [];
    const lower: [number, number][] = [];
    const mid: [number, number][] = [];
    for (let c = 0; c < cols; c++) {
      const a = f0 + (f1 - f0) * (c / cols);
      const b = f0 + (f1 - f0) * ((c + 1) / cols);
      const ia = clamp(Math.floor(a), 0, N - 1);
      const ib = clamp(Math.ceil(b), 0, N - 1);
      const st = this.bucketStats(s, ia, Math.max(ia, ib));
      const x = L + c + 0.5;
      lower.push([x, st.mn]);
      upper.push([x, st.mx]);
      mid.push([x, st.avg]);
    }
    return { type: 'env', upper, lower, mid, count: i1 - i0 + 1 };
  }

  private valueAt(s: SeriesData, time: number): number {
    const i = clamp(Math.round((time - DATA_START) / STEP), 0, N - 1);
    return s.data[i]!;
  }

  private maxInView(s: SeriesData): number {
    const i0 = clamp(Math.floor((this.view.s - DATA_START) / STEP), 0, N - 1);
    const i1 = clamp(Math.ceil((this.view.e - DATA_START) / STEP), 0, N - 1);
    let m = 0;
    let i = i0;
    const blk = s.blk;
    while (i <= i1) {
      if (i % BS === 0 && i + BS - 1 <= i1) {
        m = Math.max(m, blk.mx[i / BS]!);
        i += BS;
      } else {
        m = Math.max(m, s.data[i]!);
        i++;
      }
    }
    return m;
  }

  /* ------------------------------------------------------------------ */
  /* 布局与绘制                                                          */
  /* ------------------------------------------------------------------ */

  private layout(): void {
    const { W } = this;
    this.LAY.L = 8;
    this.LAY.R = W - 8;
    this.LAY.plotW = this.LAY.R - this.LAY.L;
    /* 上方 Pan Bar：整条 30px 都是拖拽靶，与波形视觉指示器彻底解耦 */
    this.LAY.panBarY = 6;
    this.LAY.panBarH = 30;
    this.LAY.panBarBottom = this.LAY.panBarY + this.LAY.panBarH;
    this.LAY.stepW = 26;
    this.LAY.barL = this.LAY.L + this.LAY.stepW + 4;
    this.LAY.barR = this.LAY.R - this.LAY.stepW - 4;
    this.LAY.barW = this.LAY.barR - this.LAY.barL;
    this.LAY.top = 44;
    this.LAY.panelH = 86;
    this.LAY.gap = 12;
    this.LAY.panelsBottom = this.LAY.top + 5 * this.LAY.panelH + 4 * this.LAY.gap;
    this.LAY.axisY = this.LAY.panelsBottom + 20;
    this.LAY.bubbleY = this.LAY.axisY + 6;
    this.LAY.ovY = this.LAY.axisY + 46;
    this.LAY.ovH = 28;
    this.LAY.ovBottom = this.LAY.ovY + this.LAY.ovH;
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.W = Math.max(200, rect.width);
    this.H = Math.max(200, rect.height);
    this.DPR = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.W * this.DPR);
    this.canvas.height = Math.round(this.H * this.DPR);
    this.ctx.setTransform(this.DPR, 0, 0, this.DPR, 0, 0);
    this.layout();
    this.needDraw = true;
  }

  private timeToX(time: number): number {
    const { L, plotW } = this.LAY;
    return L + ((time - this.view.s) / (this.view.e - this.view.s)) * plotW;
  }

  private xToTime(x: number): number {
    const { L, plotW } = this.LAY;
    return this.view.s + ((x - L) / plotW) * (this.view.e - this.view.s);
  }

  private tickList(): { step: number; list: number[] } {
    const step = niceStep(this.view.e - this.view.s, this.LAY.plotW);
    const list: number[] = [];
    const first = Math.ceil(this.view.s / step) * step;
    for (let t = first; t <= this.view.e; t += step) list.push(t);
    return { step, list };
  }

  private roundRect(x: number, y: number, w: number, h: number, radius: number): void {
    const r = Math.min(radius, w / 2, h / 2);
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  private panelRect(i: number): Rect {
    const { L, top, panelH, gap, plotW } = this.LAY;
    return { x: L, y: top + i * (panelH + gap), w: plotW, h: panelH };
  }

  private inPanBar(y: number): boolean {
    return y >= this.LAY.panBarY - 4 && y <= this.LAY.panBarBottom + 4;
  }

  private inOverview(y: number): boolean {
    return y >= this.LAY.ovY - 4 && y <= this.LAY.ovBottom + 4;
  }

  private overviewEdges(): { a: number; z: number } {
    const { L, plotW } = this.LAY;
    return {
      a: L + ((this.view.s - DATA_START) / TOTAL_SPAN) * plotW,
      z: L + ((this.view.e - DATA_START) / TOTAL_SPAN) * plotW,
    };
  }

  /**
   * 命中区与视觉指示器解耦：手柄命中区恒定 24px；视窗过窄时一律降级为「定位跳转」。
   * 30 秒视窗在 7 天总览上只有 ~0.05px，此时拖动框内毫无意义，必须换语义。
   */
  private overviewHit(p: { x: number; y: number }): { type: DragType; grab: number } {
    const { a, z } = this.overviewEdges();
    const w = z - a;
    const hitL = Math.abs(p.x - a) <= 12;
    const hitR = Math.abs(p.x - z) <= 12;
    if (w >= 48) {
      if (hitL && !hitR) return { type: 'edge-l', grab: 0 };
      if (hitR && !hitL) return { type: 'edge-r', grab: 0 };
    }
    if (w >= 24 && p.x > a && p.x < z) return { type: 'overview-pan', grab: p.x - a };
    return { type: 'overview-jump', grab: 0 };
  }

  private jumpTo(x: number, span: number): void {
    const t = DATA_START + ((x - this.LAY.L) / this.LAY.plotW) * TOTAL_SPAN;
    this.setRange(t - span / 2, t + span / 2, false, { noStack: true });
  }

  /* 上方平移条：整条是恒定 30px 的拖拽靶，把手只做视觉反馈、不参与命中判定。
     这样即使总览条上的视窗窄到 0.05px，平移依然可用（Fitts 定律解耦）。 */
  private drawPanBar(): void {
    const ctx = this.ctx;
    const { L, R, plotW, panBarY: y, panBarH: h, barL, barR, barW } = this.LAY;
    const span = this.view.e - this.view.s;
    const hot = this.hoverY !== null && this.inPanBar(this.hoverY);
    const active = this.drag?.type === 'panbar';
    ctx.save();
    this.roundRect(L, y, plotW, h, 6);
    ctx.fillStyle = hot ? '#eef4ff' : '#f5f8fd';
    ctx.fill();
    ctx.strokeStyle = hot ? '#a9c6f2' : '#dce5f2';
    ctx.lineWidth = 1;
    ctx.stroke();

    this.roundRect(barL, y + 6, barW, h - 12, 5);
    ctx.fillStyle = '#e8eef9';
    ctx.fill();

    const step = (x: number, glyph: string) => {
      this.roundRect(x, y + 4, 22, h - 8, 4);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = '#d5dfee';
      ctx.stroke();
      ctx.fillStyle = '#5b6b83';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, x + 11, y + h / 2);
    };
    step(L + 2, '«');
    step(R - 24, '»');

    if (barW > 430) {
      ctx.font = '10.5px sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6f7d90';
      ctx.fillText(`拖动平移 · 当前跨度 ${fmtSpan(span)}`, barL + 10, y + h / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#98a3b3';
      const parent = this.zoomStack[this.zoomStack.length - 1];
      ctx.fillText(
        parent
          ? `父窗口 ${fmtSpan(parent.e - parent.s)} · 第 ${this.zoomStack.length} 级`
          : '全量 7 天',
        barR - 10,
        y + h / 2,
      );
    }

    const cx = clamp(barL + barW / 2 + this.panOffset, barL + 30, barR - 30);
    const hw = 54;
    this.roundRect(cx - hw / 2, y + 9, hw, h - 18, 6);
    ctx.fillStyle = active ? '#2f7de1' : '#fff';
    ctx.fill();
    ctx.strokeStyle = active ? '#2f7de1' : '#c4d2e6';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = active ? 'rgba(255,255,255,.85)' : '#9fb0c6';
    ctx.lineWidth = 1.2;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(cx + k * 5, y + 12);
      ctx.lineTo(cx + k * 5, y + h - 12);
      ctx.stroke();
    }
    ctx.restore();
  }

  private draw(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);
    const ticks = this.tickList();
    const span = this.view.e - this.view.s;
    this.drawPanBar();
    const hoverInPlot =
      this.hoverY !== null && this.hoverY >= this.LAY.top && this.hoverY <= this.LAY.panelsBottom;

    // 纵向时间网格
    ctx.save();
    ctx.strokeStyle = '#eef1f6';
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    ticks.list.forEach((t) => {
      const x = Math.round(this.timeToX(t)) + 0.5;
      if (x < this.LAY.L || x > this.LAY.R) return;
      ctx.beginPath();
      ctx.moveTo(x, this.LAY.top);
      ctx.lineTo(x, this.LAY.panelsBottom);
      ctx.stroke();
    });
    ctx.restore();

    // 五个通道面板
    this.dataset.forEach((s, i) => {
      const p = this.panelRect(i);
      ctx.save();
      this.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = hexA(s.color, 0.35);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.clip();
      // 水平网格
      ctx.strokeStyle = '#f1f4f8';
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1;
      for (let k = 1; k < 4; k++) {
        const y = Math.round(p.y + (p.h * k) / 4) + 0.5;
        ctx.beginPath();
        ctx.moveTo(p.x, y);
        ctx.lineTo(p.x + p.w, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const yOf = (v: number) => p.y + p.h - 6 - (clamp(v, 0, s.yMax) / s.yMax) * (p.h - 14);
      const pts = this.buildPoints(s);
      const base = p.y + p.h - 1;
      // 渐变填充
      const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      grad.addColorStop(0, hexA(s.color, 0.2));
      grad.addColorStop(1, hexA(s.color, 0.02));
      ctx.fillStyle = grad;
      ctx.beginPath();
      if (pts.type === 'line') {
        ctx.moveTo(pts.pts[0]![0], base);
        pts.pts.forEach((q) => ctx.lineTo(q[0], yOf(q[1])));
        ctx.lineTo(pts.pts[pts.pts.length - 1]![0], base);
      } else {
        ctx.moveTo(pts.mid[0]![0], base);
        pts.mid.forEach((q) => ctx.lineTo(q[0], yOf(q[1])));
        ctx.lineTo(pts.mid[pts.mid.length - 1]![0], base);
      }
      ctx.closePath();
      ctx.fill();
      // min-max 包络（缩小到大量采样点时体现波形密度）
      if (pts.type === 'env') {
        ctx.fillStyle = hexA(s.color, 0.16);
        ctx.beginPath();
        pts.upper.forEach((q, k) =>
          k ? ctx.lineTo(q[0], yOf(q[1])) : ctx.moveTo(q[0], yOf(q[1])),
        );
        for (let k = pts.lower.length - 1; k >= 0; k--) {
          ctx.lineTo(pts.lower[k]![0], yOf(pts.lower[k]![1]));
        }
        ctx.closePath();
        ctx.fill();
      }
      // 主曲线
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1.4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      const arr = pts.type === 'line' ? pts.pts : pts.mid;
      arr.forEach((q, k) => (k ? ctx.lineTo(q[0], yOf(q[1])) : ctx.moveTo(q[0], yOf(q[1]))));
      ctx.stroke();
      // 放大到足够细节时显示采样点
      if (pts.type === 'line' && pts.count < 90) {
        ctx.fillStyle = s.color;
        pts.pts.forEach((q) => {
          ctx.beginPath();
          ctx.arc(q[0], yOf(q[1]), 2, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
      // 右上角刻度标注
      ctx.fillStyle = '#aab3c0';
      ctx.font = '11px -apple-system,"Segoe UI",sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(s.label || `${s.yMax} ${s.unit}`, p.x + p.w - 8, p.y + 7);
    });

    // 时间轴刻度
    ctx.font = '11px -apple-system,"Segoe UI",sans-serif';
    ctx.fillStyle = '#8a94a3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ticks.list.forEach((t) => {
      const x = this.timeToX(t);
      if (x < this.LAY.L + 18 || x > this.LAY.R - 18) return;
      ctx.fillText(
        ticks.step >= DAY ? fmtDate(t) : ticks.step < 60 * SEC ? fmtClock(t, true) : fmtClock(t),
        x,
        this.LAY.axisY,
      );
    });

    // 测量游标 A / B
    const drawCursor = (time: number | null, color: string, tag: string) => {
      if (time === null || time < this.view.s || time > this.view.e) return;
      const x = this.timeToX(time);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x, this.LAY.top);
      ctx.lineTo(x, this.LAY.panelsBottom);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      this.roundRect(x - 13, this.LAY.top - 1, 26, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, x, this.LAY.top + 7);
      ctx.restore();
    };
    drawCursor(this.cursorA, '#e2624f', 'A');
    drawCursor(this.cursorB, '#2f7de1', 'B');
    if (this.cursorA !== null && this.cursorB !== null) {
      const x1 = this.timeToX(this.cursorA);
      const x2 = this.timeToX(this.cursorB);
      const mx = (x1 + x2) / 2;
      const txt = `Δt = ${fmtSpan(Math.abs(this.cursorB - this.cursorA))}`;
      ctx.font = '11px sans-serif';
      const tw = ctx.measureText(txt).width + 16;
      const boxY = this.LAY.top + 30;
      ctx.fillStyle = '#202a38';
      this.roundRect(mx - tw / 2, boxY, tw, 20, 5);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, mx, boxY + 10);
      ctx.strokeStyle = 'rgba(47,125,225,.75)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x1, this.LAY.top + 27);
      ctx.lineTo(x2, this.LAY.top + 27);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 悬停游标 + 时间气泡
    if (
      this.hoverX !== null &&
      this.hoverX >= this.LAY.L &&
      this.hoverX <= this.LAY.R &&
      !this.drag &&
      hoverInPlot
    ) {
      const x = this.hoverX;
      const t = this.xToTime(x);
      ctx.save();
      ctx.strokeStyle = 'rgba(70,84,102,.55)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x, this.LAY.top);
      ctx.lineTo(x, this.LAY.panelsBottom);
      ctx.stroke();
      ctx.setLineDash([]);
      const label = fmtClock(t, span < 10 * MIN);
      ctx.font = '11px sans-serif';
      const bw = ctx.measureText(label).width + 18;
      const bx = clamp(x - bw / 2, this.LAY.L + bw / 2, this.LAY.R - bw / 2);
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#d6dde7';
      ctx.lineWidth = 1;
      this.roundRect(bx, this.LAY.bubbleY, bw, 21, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3b4655';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + bw / 2, this.LAY.bubbleY + 11);
      // 各面板交点
      this.dataset.forEach((s, i) => {
        const p = this.panelRect(i);
        const v = this.valueAt(s, t);
        const y = p.y + p.h - 6 - (clamp(v, 0, s.yMax) / s.yMax) * (p.h - 14);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(x, y, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // 框选放大提示
    if (this.boxSel) {
      const x0 = Math.min(this.boxSel.x0, this.boxSel.x1);
      const x1 = Math.max(this.boxSel.x0, this.boxSel.x1);
      ctx.fillStyle = 'rgba(47,125,225,.12)';
      ctx.fillRect(x0, this.LAY.top, x1 - x0, this.LAY.panelsBottom - this.LAY.top);
      ctx.strokeStyle = 'rgba(47,125,225,.85)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(
        x0 + 0.5,
        this.LAY.top + 0.5,
        x1 - x0 - 1,
        this.LAY.panelsBottom - this.LAY.top - 1,
      );
      ctx.setLineDash([]);
      const txt = `选区 ${fmtSpan(((x1 - x0) / this.LAY.plotW) * span)} · 松开以放大`;
      ctx.font = '11px sans-serif';
      const tw = ctx.measureText(txt).width + 16;
      ctx.fillStyle = '#2f7de1';
      this.roundRect(
        clamp((x0 + x1) / 2 - tw / 2, this.LAY.L, this.LAY.R - tw),
        this.LAY.top + 8,
        tw,
        21,
        5,
      );
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        txt,
        clamp((x0 + x1) / 2, this.LAY.L + tw / 2, this.LAY.R - tw / 2),
        this.LAY.top + 19,
      );
    }

    this.drawOverview();
  }

  private drawOverview(): void {
    const ctx = this.ctx;
    const { L, R, plotW, ovY, ovH } = this.LAY;
    ctx.save();
    this.roundRect(L, ovY, plotW, ovH, 5);
    ctx.fillStyle = '#f7f9fc';
    ctx.fill();
    ctx.strokeStyle = '#e6eaf0';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.clip();
    // 全量 CPU 缩略波形（用块金字塔）
    const s = this.dataset[0]!;
    const nb = s.blk.mn.length;
    const yOf = (v: number) => ovY + ovH - 4 - (v / s.yMax) * (ovH - 8);
    const xOf = (b: number) => L + (b / nb) * plotW;
    ctx.fillStyle = hexA(s.color, 0.28);
    ctx.beginPath();
    ctx.moveTo(L, ovY + ovH);
    for (let b = 0; b < nb; b++) {
      ctx.lineTo(xOf(b), yOf(s.blk.mx[b]!));
    }
    ctx.lineTo(R, ovY + ovH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = hexA(s.color, 0.75);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let b = 0; b < nb; b++) {
      const x = xOf(b);
      if (b) ctx.lineTo(x, yOf(s.blk.sum[b]!));
      else ctx.moveTo(x, yOf(s.blk.sum[b]!));
    }
    ctx.stroke();
    // 视窗指示：视觉宽度可以窄到 6px，但命中区恒定 ≥24px（见 overviewHit）
    const a = L + ((this.view.s - DATA_START) / TOTAL_SPAN) * plotW;
    const z = L + ((this.view.e - DATA_START) / TOTAL_SPAN) * plotW;
    const visW = z - a;
    const cx = (a + z) / 2;
    const rx = cx - Math.max(6, visW) / 2;
    const rw = Math.max(6, visW);
    ctx.fillStyle = 'rgba(28,42,68,.10)';
    ctx.fillRect(L, ovY, rx - L, ovH);
    ctx.fillRect(rx + rw, ovY, R - (rx + rw), ovH);
    ctx.fillStyle = 'rgba(47,125,225,.13)';
    ctx.fillRect(rx, ovY, rw, ovH);
    ctx.strokeStyle = '#2f7de1';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rx + 0.5, ovY + 0.5, Math.max(1, rw - 1), ovH - 1);
    ctx.fillStyle = '#2f7de1';
    if (visW >= 48) {
      // 只有视窗足够宽时才画边界手柄，避免两个 6px 靶重叠导致「抓到调跨度」
      ctx.fillRect(rx - 2, ovY + ovH / 2 - 7, 4, 14);
      ctx.fillRect(rx + rw - 2, ovY + ovH / 2 - 7, 4, 14);
    }
    // 恒定中心定位三角：任何缩放级别都能一眼看到当前视窗落在 7 天的哪里
    ctx.beginPath();
    ctx.moveTo(cx - 5, ovY + 2);
    ctx.lineTo(cx + 5, ovY + 2);
    ctx.lineTo(cx, ovY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const tag = '全量定位 · 7 天';
    ctx.font = '10px sans-serif';
    const tw = ctx.measureText(tag).width + 14;
    ctx.fillStyle = 'rgba(255,255,255,.88)';
    this.roundRect(L + 5, ovY + 4, tw, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#8a94a3';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, L + 12, ovY + 12);
  }

  /* ------------------------------------------------------------------ */
  /* UI 快照（状态栏 + 指标卡）                                           */
  /* ------------------------------------------------------------------ */

  private emitUi(): void {
    const span = this.view.e - this.view.s;
    const step = niceStep(span, this.LAY.plotW);
    const readout =
      this.hoverX !== null
        ? this.xToTime(this.hoverX)
        : this.cursorA !== null
          ? this.cursorA
          : this.view.e;
    const t = clamp(readout, DATA_START, DATA_END);
    const zoom = HOUR / span;
    // 跨度 ≥ 1 天时只显示「时:分」会两头一模一样，必须带上日期
    const showDate = span >= DAY;
    const clock = (time: number) => (showDate ? fmtDate(time) : fmtClock(time, span < 10 * MIN));

    this.callbacks.onUi({
      status: {
        start: clock(this.view.s),
        end: clock(this.view.e),
        span: fmtSpan(span),
        timebase: `${fmtSpan(step)} / 格`,
        samples: Math.round(span / STEP).toLocaleString(),
        zoom: `×${zoom >= 1 ? zoom.toFixed(zoom < 10 ? 1 : 0) : zoom.toFixed(3)}`,
        cursor: clock(t),
        delta:
          this.cursorA !== null && this.cursorB !== null
            ? fmtSpan(Math.abs(this.cursorB - this.cursorA))
            : null,
        depth: this.zoomStack.length,
      },
      metrics: this.dataset.map((s) => ({
        key: s.key,
        name: s.name,
        color: s.color,
        value: s.fmt(this.valueAt(s, t)),
        sub: s.sub(this.maxInView(s)),
      })),
    });
  }

  /* ------------------------------------------------------------------ */
  /* 动画循环                                                            */
  /* ------------------------------------------------------------------ */

  private loop = (): void => {
    if (this.animating) {
      const p = clamp((performance.now() - this.animT0) / ANIM_MS, 0, 1);
      const k = 1 - Math.pow(1 - p, 3);
      this.view.s = this.animFrom.s + (this.animTo.s - this.animFrom.s) * k;
      this.view.e = this.animFrom.e + (this.animTo.e - this.animFrom.e) * k;
      if (p >= 1) {
        this.view.s = this.target.s;
        this.view.e = this.target.e;
        this.animating = false;
      }
      this.needDraw = true;
    }
    if (this.needDraw) {
      this.draw();
      this.emitUi();
      this.needDraw = false;
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  /* ------------------------------------------------------------------ */
  /* 交互                                                                */
  /* ------------------------------------------------------------------ */

  private local(event: MouseEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    if (this.locked) return;
    const p = this.local(event);
    const inPlot =
      p.x >= this.LAY.L && p.x <= this.LAY.R && !this.inOverview(p.y) && !this.inPanBar(p.y);
    const anchor = inPlot ? this.xToTime(p.x) : (this.view.s + this.view.e) / 2;
    const dy = clamp(event.deltaY, -120, 120);
    // 触控板 / 鼠标滚轮统一映射为指数缩放，保证连续、可逆
    this.zoomAt(anchor, Math.exp((dy / 120) * 0.42), true);
  };

  private onMouseDown = (event: MouseEvent): void => {
    const p = this.local(event);

    // 1) 上方平移条：整条 30px 是拖拽靶，两端 24px 按钮做单视窗步进
    if (this.inPanBar(p.y)) {
      if (!this.locked) {
        if (p.x <= this.LAY.L + this.LAY.stepW) {
          this.panBy(-(this.view.e - this.view.s) * 0.8);
        } else if (p.x >= this.LAY.R - this.LAY.stepW) {
          this.panBy((this.view.e - this.view.s) * 0.8);
        } else {
          this.drag = {
            type: 'panbar',
            x0: p.x,
            y0: p.y,
            button: event.button,
            startS: this.view.s,
            startE: this.view.e,
            moved: false,
            grab: 0,
          };
          this.canvas.classList.add('grabbing');
          this.animating = false;
        }
      }
      event.preventDefault();
      return;
    }

    // 2) 下方总览条：定位器。窄视窗下点击/拖动一律「以该点为中心跳转」
    if (this.inOverview(p.y) && !this.locked) {
      const hit = this.overviewHit(p);
      const span = this.view.e - this.view.s;
      this.drag = {
        type: hit.type,
        x0: p.x,
        y0: p.y,
        button: event.button,
        startS: this.view.s,
        startE: this.view.e,
        moved: false,
        grab: hit.grab,
      };
      if (hit.type === 'overview-jump') {
        this.jumpTo(p.x, span);
        this.markCustom();
      }
      event.preventDefault();
      return;
    }

    // 3) 波形区：拖拽平移 / Shift 框选放大 / 单击放游标
    const boxMode = event.shiftKey;
    this.drag = {
      type: boxMode ? 'box' : 'pan',
      x0: p.x,
      y0: p.y,
      button: event.button,
      startS: this.view.s,
      startE: this.view.e,
      moved: false,
      grab: 0,
    };
    if (boxMode) this.boxSel = { x0: p.x, x1: p.x };
    else this.canvas.classList.add('grabbing');
    this.animating = false;
    event.preventDefault();
  };

  /**
   * 悬停与拖拽都挂在 window 上：拖到画布外仍要跟手，鼠标离开画布也要立刻清掉悬停游标。
   * 坐标统一换算成画布局部坐标，超出画布就视为「不在图内」。
   */
  private onWindowMouseMove = (event: MouseEvent): void => {
    const p = this.local(event);
    const inside = p.x >= 0 && p.x <= this.W && p.y >= 0 && p.y <= this.H;
    this.hoverX = inside ? p.x : null;
    this.hoverY = inside ? p.y : null;
    this.canvas.classList.toggle('on-panbar', inside && this.inPanBar(p.y) && !this.drag);
    this.needDraw = true;

    if (!this.drag) return;
    const drag = this.drag;
    drag.moved = drag.moved || Math.abs(p.x - drag.x0) > 3 || Math.abs(p.y - (drag.y0 || 0)) > 3;
    const span = drag.startE - drag.startS;
    const dx = p.x - drag.x0;
    if (drag.type === 'panbar' && !this.locked) {
      // 灵敏度只跟「当前视窗跨度」走：拖满一条 = 平移 2 个视窗，任何缩放级别手感一致
      const dt = (-dx / this.LAY.barW) * span * 2;
      const s = clamp(drag.startS + dt, DATA_START, DATA_END - span);
      this.view.s = this.target.s = s;
      this.view.e = this.target.e = s + span;
      this.panOffset = clamp(dx, -this.LAY.barW / 2 + 40, this.LAY.barW / 2 - 40);
    } else if (drag.type === 'pan' && !this.locked) {
      const dt = (-dx / this.LAY.plotW) * span;
      const s = clamp(drag.startS + dt, DATA_START, DATA_END - span);
      this.view.s = this.target.s = s;
      this.view.e = this.target.e = s + span;
    } else if (drag.type === 'box' && this.boxSel) {
      this.boxSel.x1 = clamp(p.x, this.LAY.L, this.LAY.R);
    } else if (drag.type === 'overview-jump' && !this.locked) {
      // 窄视窗下按住拖动 = 连续跟随定位
      this.jumpTo(p.x, span);
    } else if (drag.type === 'overview-pan' && !this.locked) {
      const ns = DATA_START + ((p.x - drag.grab - this.LAY.L) / this.LAY.plotW) * TOTAL_SPAN;
      this.setRange(ns, ns + span, false, { noStack: true });
    } else if (drag.type === 'edge-l' && !this.locked) {
      const nt = clamp(
        DATA_START + ((p.x - this.LAY.L) / this.LAY.plotW) * TOTAL_SPAN,
        DATA_START,
        this.view.e - MIN_SPAN,
      );
      this.setRange(nt, this.view.e, false, { noStack: true });
    } else if (drag.type === 'edge-r' && !this.locked) {
      const nt = clamp(
        DATA_START + ((p.x - this.LAY.L) / this.LAY.plotW) * TOTAL_SPAN,
        this.view.s + MIN_SPAN,
        DATA_END,
      );
      this.setRange(this.view.s, nt, false, { noStack: true });
    }
    this.needDraw = true;
  };

  private onWindowMouseUp = (event: MouseEvent): void => {
    if (!this.drag) return;
    const drag = this.drag;
    const p = this.local(event);
    if (drag.type === 'box' && this.boxSel) {
      const x0 = Math.min(drag.x0, this.boxSel.x1);
      const x1 = Math.max(drag.x0, this.boxSel.x1);
      if (x1 - x0 > 8 && !this.locked) {
        this.setRange(this.xToTime(x0), this.xToTime(x1), true, { forceStack: true });
        this.markCustom();
      }
      this.boxSel = null;
    } else if (drag.type === 'pan' && !drag.moved && !this.locked) {
      // 单击放置测量游标
      const t = this.xToTime(clamp(p.x, this.LAY.L, this.LAY.R));
      if (drag.button === 2) this.cursorB = t;
      else this.cursorA = t;
    } else if (drag.type === 'panbar' && drag.moved) {
      this.markCustom();
    } else if (drag.type === 'overview-pan' || drag.type === 'edge-l' || drag.type === 'edge-r') {
      if (drag.moved) this.markCustom();
    }
    if (drag.moved && drag.type === 'pan') this.markCustom();
    this.panOffset = 0;
    this.canvas.classList.remove('grabbing');
    this.drag = null;
    this.needDraw = true;
  };

  private onMouseLeave = (): void => {
    if (!this.drag) {
      this.hoverX = null;
      this.hoverY = null;
      this.needDraw = true;
    }
  };

  private onContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private onDoubleClick = (event: MouseEvent): void => {
    event.preventDefault();
    if (!this.locked) this.fitAll();
  };

  private onWindowResize = (): void => {
    this.resize();
  };
}

export { RANGE_PRESETS };
