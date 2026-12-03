/**
 * 内联 SVG 的导出工具：由原独立页面的 <script> 迁移而来。
 *
 * 与原实现保持一致：补 xmlns，缺 viewBox 时按 getBBox 兜底，
 * 有 viewBox 但没 width/height 时补上（否则某些查看器打开是 0 尺寸）。
 * 复制带 execCommand 兜底，覆盖非安全上下文（比如 file:// 打开单文件产物）。
 */

function svgSource(id: string): string {
  const el = document.getElementById(id) as SVGSVGElement | null;
  if (!el) throw new Error(`找不到 SVG：#${id}`);
  const clone = el.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

  if (!clone.getAttribute('viewBox')) {
    const box = el.getBBox();
    clone.setAttribute('viewBox', `${box.x} ${box.y} ${box.width} ${box.height}`);
  }
  const vb = (clone.getAttribute('viewBox') || '').split(/[\s,]+/);
  if (vb.length === 4 && !clone.getAttribute('width')) {
    clone.setAttribute('width', vb[2] ?? '0');
    clone.setAttribute('height', vb[3] ?? '0');
  }

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    `<!-- ${document.title} -->\n` +
    new XMLSerializer().serializeToString(clone)
  );
}

/** 下载某张图为 <name>.svg */
export function dl(id: string, name: string): void {
  const src = svgSource(id);
  const blob = new Blob([src], { type: 'image/svg+xml;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${name}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** 复制某张图的 SVG 源码到剪贴板（带 execCommand 兜底） */
export function cp(id: string): void {
  const src = svgSource(id);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    void navigator.clipboard.writeText(src).then(() => {
      alert('SVG 源码已复制到剪贴板');
    });
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = src;
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    alert('SVG 源码已复制');
  } catch {
    alert('复制失败，请手动选择');
  }
  document.body.removeChild(ta);
}
