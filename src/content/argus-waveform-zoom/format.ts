import { DAY, HOUR, MIN, SEC } from './data';

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function fmtClock(time: number, withSeconds = false): string {
  const d = new Date(time);
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return withSeconds ? `${hm}:${pad(d.getSeconds())}` : hm;
}

export function fmtDate(time: number): string {
  const d = new Date(time);
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 跨度的中文可读写法：30 秒 / 1 分 20 秒 / 6 小时 / 7 天 */
export function fmtSpan(ms: number): string {
  if (ms < MIN) return `${(ms / SEC).toFixed(ms < 10 * SEC ? 1 : 0)} 秒`;
  if (ms < HOUR) {
    const m = Math.floor(ms / MIN);
    const s = Math.round((ms % MIN) / SEC);
    return `${m} 分${s ? ` ${s} 秒` : ''}`;
  }
  if (ms < DAY) {
    const h = Math.floor(ms / HOUR);
    const m = Math.round((ms % HOUR) / MIN);
    return `${h} 小时${m ? ` ${m} 分` : ''}`;
  }
  return `${(ms / DAY).toFixed(ms < 2 * DAY ? 1 : 0)} 天`;
}

/** 时间轴候选步长（秒） */
const TICKS = [
  1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10800, 21600, 43200, 86400, 172800,
  604800,
].map((x) => x * SEC);

/** 根据视窗跨度和绘图宽度挑一个「好看」的刻度步长 */
export function niceStep(span: number, plotWidth: number): number {
  const want = span / Math.max(3, Math.floor(plotWidth / 118));
  for (const tick of TICKS) if (tick >= want) return tick;
  return TICKS[TICKS.length - 1]!;
}
