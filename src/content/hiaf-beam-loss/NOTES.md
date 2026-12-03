# HIAF 束流损失与探测机制

以 `renderer: static` 接入：页面源码在 `public/demos/hiaf-beam-loss/index.html`，
元数据和首页封面在本目录。站点版与离线单文件版由现有构建脚本生成。

原始演示：`beam-loss-demostration.html`（2026-11-04 / hiaf-html / outputs）。
保留原始合成事件、阈值、饱和、边沿计数及交互逻辑；首次接入只做排版整理、
字体替换、导航和窄屏示意图滚动适配。数据是教学合成数据，公开参考及原作者署名保留在页尾。

## 字体

HTML 控件、SVG 标注、Canvas 文字统一为 **Noto Sans CJK SC**，常规体 400、粗体 700。
字体来自 Noto CJK 官方发行版（本次源文件为 Windows 已安装的 OTF），按页面全部可打印字符
裁成 WOFF2 并内嵌。提取范围包括脚本中的动态文案和 SVG 模板，并解码 HTML 实体，
因此离线运行也有完整字形；浏览器加载字体后会主动重绘 Canvas。

- 上游：[notofonts/noto-cjk](https://github.com/notofonts/noto-cjk)
- 许可：[SIL Open Font License 1.1](https://github.com/notofonts/noto-cjk/blob/main/Sans/LICENSE)
- 字体版权和完整许可同时保留在 HTML 注释及字体元数据中，单独外发 HTML 也不会丢失。
- 无字体 CDN 请求，无须将整套 CJK 字库放入站点。

修改页面文案后，需要重新生成子集。普通 `npm run build:all` 不需要 Python 或源字体。
字体子集工具使用 `fonttools[woff]`（首次生成版本 4.69.1）：

```powershell
python -m pip install --target .baseline/font-tools 'fonttools[woff]==4.69.1'
$env:PYTHONPATH = Join-Path (Get-Location) '.baseline/font-tools'
Invoke-WebRequest -Uri 'https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/LICENSE' -OutFile '.baseline/noto-cjk-OFL.txt'
python -X utf8 scripts/subset-beam-loss-font.py --regular 'C:\Windows\Fonts\NotoSansCJKsc-Regular.otf' --bold 'C:\Windows\Fonts\NotoSansCJKsc-Bold.otf' --license '.baseline/noto-cjk-OFL.txt'
npx prettier --write public/demos/hiaf-beam-loss/index.html
```

其他系统把两个字体参数换成官方 OTF 的实际路径即可。子集脚本检查字体族和字形覆盖，
缺字时中止，避免默默混入系统字体。

## 导航与封面

站点页面使用相对路径返回首页；通过 HTTP 打开的 `single/` 版也能返回站点首页。
`file://` 离线打开时隐藏返回链接，显示“离线演示”。

封面固定使用 BRing 注入、低水平束损和默认阈值，暂停在下一比较器事件，
等待字体加载后截取场景和探测信号区域，输出 1280 × 720。
刷新封面：`node scripts/oneoff/beam-loss-preview.mjs`。

## 验收

`tests/e2e/beam-loss.spec.ts` 覆盖场景、信号与读出链、触发/播放、持续有效与边沿计数、
阈值/饱和、缩放/游标、字体、全屏和窄屏布局；已加入 Playwright 桌面及移动端项目。
单文件版的字体加载与零外部请求另由 `tests/e2e/single.spec.ts` 验证。

```powershell
npm run verify
npx playwright test tests/e2e/beam-loss.spec.ts tests/e2e/site.spec.ts tests/e2e/single.spec.ts
```
