// 一次性：算颜色对比度，用于把设计令牌调到 WCAG AA（4.5:1）
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const cases = [
  ['正文/卡片描述', '#6b7789', '#ffffff'],
  ['正文/卡片描述 备选', '#616c7e', '#ffffff'],
  ['正文/卡片描述 备选2', '#5c6779', '#ffffff'],
  ['标签文字', '#738097', '#f1f4f9'],
  ['标签文字 备选', '#5f6b80', '#f1f4f9'],
  ['标签文字 备选2', '#5a6478', '#f1f4f9'],
  ['DEMO 标签', '#2f7de1', '#ffffff'],
  ['DEMO 标签 备选', '#1b4fa8', '#ffffff'],
  ['DEMO 标签 备选2', '#2264c4', '#ffffff'],
  ['选中 chip 白字', '#ffffff', '#2f7de1'],
  ['选中 chip 备选', '#ffffff', '#2470d0'],
  ['选中 chip 备选2', '#ffffff', '#1f66c4'],
  ['日期/次要文字', '#a8b2c1', '#ffffff'],
  ['日期/次要文字 备选', '#6b7789', '#ffffff'],
  ['日期/次要文字 备选2', '#7d8899', '#ffffff'],
];

for (const [label, fg, bg] of cases) {
  const r = ratio(fg, bg);
  console.log(`${label.padEnd(22)} ${fg} on ${bg}  = ${r.toFixed(2)}  ${r >= 4.5 ? 'OK' : '不足'}`);
}
