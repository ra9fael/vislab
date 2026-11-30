/**
 * Argus 演示数据：7 天、10 秒采样、5 个通道。
 *
 * 数据是确定性伪随机生成的（固定种子），所以「重新采集」只换种子、不联网 ——
 * 产物保持零外部请求，截图对比也可复现。
 */

export const DAY = 86_400_000;
export const HOUR = 3_600_000;
export const MIN = 60_000;
export const SEC = 1000;

/** 采样间隔 10 秒 */
export const STEP = 10_000;
/** 采样块大小：多分辨率金字塔的一级 */
export const BS = 64;

export const DATA_END = new Date(2026, 10, 11, 22, 20, 0).getTime();
export const DATA_START = DATA_END - 7 * DAY;
export const N = Math.round((DATA_END - DATA_START) / STEP) + 1;
export const TOTAL_SPAN = DATA_END - DATA_START;
/** 最大放大：30 秒视窗 */
export const MIN_SPAN = 30 * SEC;

export interface BlockStats {
  mn: Float32Array;
  mx: Float32Array;
  sum: Float64Array;
}

export interface SeriesMeta {
  key: string;
  name: string;
  color: string;
  yMax: number;
  unit: string;
  sub: (value: number) => string;
  fmt: (value: number) => string;
  label?: string;
}

export interface SeriesData extends SeriesMeta {
  data: Float32Array;
  blk: BlockStats;
}

export const SERIES: readonly SeriesMeta[] = [
  {
    key: 'cpu',
    name: 'CPU',
    color: '#2aa9d6',
    yMax: 16,
    unit: '%',
    sub: (v) => `最高 ${v.toFixed(1)} %`,
    fmt: (v) => `${v.toFixed(1)} %`,
  },
  {
    key: 'mem',
    name: '内存',
    color: '#7c6cf0',
    yMax: 96,
    unit: 'GB',
    sub: (v) => `峰值 ${v.toFixed(1)} GB`,
    fmt: (v) => `${v.toFixed(1)} GB`,
  },
  {
    key: 'disk',
    name: '磁盘',
    color: '#e5a13c',
    yMax: 100,
    unit: 'MB/s',
    sub: (v) => `峰值 ${rate(v)}`,
    fmt: (v) => rate(v),
    label: '100 MB/s',
  },
  {
    key: 'net',
    name: '网络',
    color: '#32b87b',
    yMax: 50,
    unit: 'MB/s',
    sub: (v) => `峰值 ${rate(v)}`,
    fmt: (v) => rate(v),
    label: '50 MB/s',
  },
  {
    key: 'gpu',
    name: 'GPU',
    color: '#e2568d',
    yMax: 60,
    unit: '%',
    sub: (v) => `峰值 ${v.toFixed(0)} % · 8 GB`,
    fmt: (v) => `${v.toFixed(0)} %`,
  },
];

export function rate(value: number): string {
  return value < 1 ? `${Math.round(value * 1024)} KB/s` : `${value.toFixed(1)} MB/s`;
}

/** 确定性 PRNG（mulberry32）：同一种子 → 同一份数据 */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 块金字塔：全览时用块统计，避免逐点扫描 6 万个采样 */
function buildBlocks(arr: Float32Array): BlockStats {
  const nb = Math.ceil(N / BS);
  const mn = new Float32Array(nb);
  const mx = new Float32Array(nb);
  const sum = new Float64Array(nb);
  for (let b = 0; b < nb; b++) {
    let lo = Infinity;
    let hi = -Infinity;
    let total = 0;
    let count = 0;
    const start = b * BS;
    const end = Math.min(N, start + BS);
    for (let i = start; i < end; i++) {
      const v = arr[i]!;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
      total += v;
      count++;
    }
    mn[b] = lo;
    mx[b] = hi;
    sum[b] = total / count;
  }
  return { mn, mx, sum };
}

/**
 * 生成一份新数据。`seedOffset` 每次「重新采集」加一，用来换一组脉冲位置。
 */
export function generate(seedOffset = 0): SeriesData[] {
  const rnd = mulberry32(20261111 + seedOffset);
  const channels = SERIES.map(() => new Float32Array(N));
  const [cpu, mem, disk, net, gpu] = channels as [
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
  ];

  // 事件脉冲：center 是相对 DATA_END 的分钟偏移
  const pulses: Record<string, [number, number, number][]> = {
    cpu: [
      [-53, 5, 0.3],
      [-42, 6, 0.25],
      [-18, 5, 0.22],
      [-3, 1.2, 0.6],
      [-140, 4, 0.4],
      [-320, 7, 0.3],
      [-1500, 6, 0.5],
      [-4200, 5, 0.4],
    ],
    disk: [
      [-44, 96, 0.09],
      [-2, 24, 0.12],
      [-95, 12, 0.25],
      [-260, 70, 0.08],
      [-1800, 88, 0.1],
      [-5000, 60, 0.12],
    ],
    net: [
      [-55, 7, 0.15],
      [-46, 46, 0.12],
      [-5, 2, 0.4],
      [-210, 30, 0.15],
      [-2400, 42, 0.12],
      [-6100, 38, 0.14],
    ],
  };

  for (let i = 0; i < N; i++) {
    const time = DATA_START + i * STEP;
    const hourPhase = Math.sin((time / HOUR) * 0.9) + 0.5 * Math.sin(time / (6 * HOUR));
    const dayPhase = Math.sin((time / DAY) * 2 * Math.PI);
    cpu[i] = 5.6 + 0.9 * hourPhase + 1.5 * rnd() + 0.4 * Math.sin(i / 17);
    mem[i] = 63.4 + 0.35 * dayPhase + 0.12 * Math.sin(i / 230) + (i % 977 < 3 ? 0.25 : 0);
    disk[i] =
      0.12 + 0.22 * Math.abs(Math.sin(i / 13)) + 0.35 * Math.pow(rnd(), 7) + 0.02 * hourPhase;
    net[i] = 0.07 + 0.12 * Math.abs(Math.sin(i / 29)) + 0.22 * Math.pow(rnd(), 9);
    gpu[i] = 35.5 + 2.6 * Math.sin(i / 140) + 1.2 * Math.sin(i / 23) + 1.7 * rnd() + 0.8 * dayPhase;
  }

  const addPulse = (arr: Float32Array, minutes: number, amp: number, widthMin: number) => {
    const center = DATA_END + minutes * MIN;
    const ci = (center - DATA_START) / STEP;
    const half = (widthMin * MIN) / STEP;
    const a = Math.max(0, Math.floor(ci - half * 4));
    const b = Math.min(N - 1, Math.ceil(ci + half * 4));
    for (let i = a; i <= b; i++) {
      const x = (i - ci) / half;
      arr[i]! += amp * Math.exp(-x * x * 1.6) * (1 + 0.18 * (rnd() - 0.5));
    }
  };

  pulses.cpu!.forEach((p) => addPulse(cpu, p[0], p[1], p[2]));
  pulses.disk!.forEach((p) => addPulse(disk, p[0], p[1], p[2]));
  pulses.net!.forEach((p) => addPulse(net, p[0], p[1], p[2]));

  // 给 7 天全览增加一些零散事件
  for (let k = 0; k < 26; k++) {
    const m = -(60 + rnd() * 9900);
    addPulse(cpu, m, 2 + rnd() * 6, 0.3 + rnd() * 0.6);
    addPulse(disk, m + (rnd() - 0.5) * 20, 8 + rnd() * 80, 0.1 + rnd() * 0.2);
    addPulse(net, m + (rnd() - 0.5) * 20, 4 + rnd() * 36, 0.1 + rnd() * 0.2);
  }

  for (let i = 0; i < N; i++) {
    cpu[i] = Math.min(15.9, Math.max(0, cpu[i]!));
    mem[i] = Math.min(95, Math.max(0, mem[i]!));
    disk[i] = Math.min(100, Math.max(0, disk[i]!));
    net[i] = Math.min(50, Math.max(0, net[i]!));
    gpu[i] = Math.min(60, Math.max(0, gpu[i]!));
  }

  return SERIES.map((meta, index) => ({
    ...meta,
    data: channels[index]!,
    blk: buildBlocks(channels[index]!),
  }));
}
