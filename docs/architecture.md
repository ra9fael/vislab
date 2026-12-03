# 架构说明

## 构建形态：MPA，不是 SPA

站点是**多页应用**：每个条目一个 HTML 入口，各自独立打包。

```
index.html                        → src/site/main.tsx
demos/<slug>/index.html           → src/content/<slug>/main.tsx     （由 gen-shells 生成）
tutorials/<slug>/index.html       → src/content/<slug>/main.tsx
notes/<slug>/index.html           → src/content/<slug>/main.tsx
```

`kind` 决定 URL 前缀：`demo → demos/`、`tutorial → tutorials/`、`note → notes/`。
它只是「放哪个目录、进首页哪一组」，与内容形式无关 —— 一篇不是教程的独立页面用 `note`，
不需要为了 URL 好看而把自己写进 `tutorials/`。

为什么不用 React Router 做单页应用：

| 约束                                  | MPA                 | SPA                                      |
| ------------------------------------- | ------------------- | ---------------------------------------- |
| 条目用目录 URL `./demos/<slug>/` 访问 | ✅                  | 需要服务端 rewrite 或 hash 路由          |
| 打开首页不加载 Canvas/幻灯片代码      | ✅ 天然按页分包     | 要手动 `React.lazy` 且首屏仍有路由运行时 |
| 每条能单独产出单文件版                | ✅ 一个入口一次构建 | ❌ 单文件得把全站打进去                  |
| 相对路径铁律                          | ✅ `base: './'`     | 需要 base 感知的路由                     |

代价是没有客户端路由（也不需要 —— 页面之间是整页跳转），筛选状态用 URL query 表达即可。

## 目录职责

```
src/
├── site/        首页：卡片墙、搜索、标签筛选。不依赖任何 content 的实现细节，只读 meta.json
├── shared/      跨条目复用：doc 版式（教程）、deck 引擎（幻灯片）、UI 小组件
├── content/     每个条目一个目录，自带 meta.json + 入口 + 私有组件
└── styles/      设计令牌与全局基础样式
```

**依赖方向只能是 `content → shared → styles`**，反过来不行。首页 `site/` 只读 `meta.json`，不 import 任何 content 模块，否则首页体积会被内容拖垮。

## 内容真源

`src/content/<slug>/meta.json` 是唯一真源：

```
meta.json ──┬─→ src/site/registry.ts（import.meta.glob，构建期打包）
            ├─→ scripts/gen-shells.mjs（生成 MPA 入口壳）
            ├─→ scripts/gen-index.mjs（生成 public/demos.json，对外快照）
            └─→ scripts/build-single.mjs（单文件构建的条目清单）
```

旧链路是 `meta.json → tools/build_index.py → demos.json → fetch → 内嵌 fallback`，四跳，而且
`demos.json` 与 `index.html` 里的 fallback 副本**已经漂移**（缺 `featured` 字段、顺序不同）。
现在只有一份数据，`demos.json` 是产物不是输入。

`renderer` 字段表示渲染方式：

- `react`（默认）：由 `src/content/<slug>/main.tsx` 渲染，`gen-shells` 生成入口壳
- `static`：页面由 `public/<dir>/<slug>/index.html` 原样提供，适合已经写好的单文件 HTML

`surface` 字段表示曝光档位：

- `card`（默认）：首页卡片墙 + 索引
- `index`：只进首页索引，不上卡片墙（适合没有封面的一次性页面）
- `hidden`：卡片和索引都不进，只能通过直链访问

迁移一个条目 = 把 `static` 改成 `react`（或删掉该字段）+ 删掉 `public/` 下的旧副本。

## 样式：设计令牌为主，Tailwind 只进一个图层

站点主体（首页、教程、deck）用 `src/styles/tokens.css` + 手写 CSS，配色和排版都从设计令牌取值。

`demos/mini-claude-code` 与 `demos/mini-claude-code-slides` 是从独立教学仓库整体迁入的，
原本就用 Tailwind 写了几百个工具类。为了不重写整页样式，仓库里保留了一套**收窄范围**的 Tailwind：

```
tailwind.config.js   content 只扫这两个目录
postcss.config.js    tailwindcss + autoprefixer
src/shared/mini/theme.css   @tailwind base/components/utilities（只被这两个条目 import）
```

因为 Vite 是按 HTML 入口切 CSS 的，`theme.css` 只会被这两个页面的产物加载；首页和教程页
的 CSS 完全不经过 Tailwind 的 preflight。新增条目如果不想引入第二套样式语言，继续用手写 CSS 即可。

> 一个容易踩的坑：`@mdx-js/rollup` 默认把 `.md` 也当 MDX，并且在判断类型前会丢掉 `?raw` 查询串。
> 于是 `import text from './x.md?raw'` 会被编译成 React 组件而不是字符串。仓库里的 MDX 插件
> 显式设置了 `include: /\.mdx$/`，所以 `.md` 可以安全地用 `?raw` 读取。

## 校验发生在构建期

`build/validate-content.ts` 是一个 Vite 插件，在 dev 与 build 两条路径上都跑：

- `meta.json` 字段合法性（zod，`.strict()`，拼错的键会报错）
- slug 唯一性（URL 撞车）
- 缩略图、入口文件是否存在
- `renderer=static` 的条目在 `public/` 下是否真有页面

失败信息带文件路径和字段名，直接告诉你去改哪一行。**zod 因此不进浏览器包。**

## 单文件产物

`dist/single/` 与 `dist/` 路径结构对齐，方便对照排查：

```
dist/single/tutorials/github-pages-deploy/index.html
dist/       tutorials/github-pages-deploy/index.html
```

单文件由 `scripts/build-single.mjs` 逐条构建（`vite-plugin-singlefile` 要求单入口），
`renderer=static` 的条目本身就是单文件，直接复制；两类产物都做同一条自检 —— 无任何外链。
这个目录的存在意义是：**离线演示、邮件/微信外发、U 盘拷贝**。

## 幻灯片引擎（`shared/deck`）

两个 deck（`demos/html-slides-101`、`tutorials/winget-pkgs-contribute`）共用一套引擎，入口只有 4 个概念：

- `slides`：`{ id, title, group?, Component }[]`，由各条目的 `slides.ts` / `slides/{zh,en}/index.ts` 汇总
- `Deck`：舞台、翻页、转场、Toast 根节点
- `DeckBar` / `DeckOverlays`：底栏与目录抽屉、概览墙
- 功能开关：`toc / wall / help / dots / progress / fullscreen / language / bar / clickToAdvance`

版式有两档：`scaleMode="fixed"`（1280×720 定尺，整体缩放）与 `fluid`（自适应宽度）。
单页内容超高的处理是等比缩小（`useBodyFit`，最低 75%），**不出现滚动条** —— 演示时没人会去滚 slide。

内容用 MDX 写，代码高亮在构建期完成：

- 围栏代码块走 `rehype-pretty-code`（只能放在 MDX 顶层）
- 嵌在卡片里的代码写 `<pre data-lang="bash">{JSON}</pre>`，由 `build/mdx-code-blocks.ts`
  在 MDX 编译前换成 `<CodeBlock html={…} />`（shiki `structure:'inline'`）
- 因此产物里既没有高亮运行时，也没有 CDN 请求；`CodeBlock` 只负责渲染上色好的 HTML

双语 deck 按语言拆 chunk：`slides/zh/index.ts` 与 `slides/en/index.ts` 各自 eager 一份目录元数据
（标题、分组即时可用），正文组件按语言动态 `import()`，切换语言才加载另一份。

## 为什么没引 reveal.js / Slidev

评估结论（P2 已按此实现）：

| 需求                             | reveal.js  | Slidev     | 自写 Deck                 |
| -------------------------------- | ---------- | ---------- | ------------------------- |
| 分组 TOC（33 页分 8 组）         | ✗          | 需插件     | ✓                         |
| 概览墙带「Step 3 · P11–P18」标签 | 只有缩略图 | 需自定义   | ✓                         |
| 双语整页切换                     | ✗          | 需插件     | ✓                         |
| 每页独立 chunk（MPA 分包）       | 勉强       | ✗ 自带 SPA | ✓                         |
| 单文件输出                       | ✓          | 需另配     | ✓                         |
| 白送的键盘/触摸/进度条           | ✓          | ✓          | 引库（5.8 + 9.8 KB gzip） |

关键冲突是**DOM 归属**：reveal.js 自己拥有 `<section>`，而 MDX 内容得由 React 渲染，两者抢同一个 DOM，
双语切换会退化成今天 `innerHTML` 的 React 版。Slidev 几乎全给，但它是 Vue + 自有构建，会打破
「React + Vite MPA + 每条一份单文件」。

所以：**引擎自写约 250 行状态机，所有真正的轮子（转场、手势、快捷键、toast、高亮）全部引库。**
如果以后确定要 PDF 导出/演讲者备注，那才是接 reveal.js 的时机。

## 波形页为什么还是自绘 Canvas

`demos/argus-waveform-zoom` 也做过 uPlot 评估（2026-11-30）：5 个面板、6 万点、min-max band、
锚点缩放、拖拽平移都跑通了，全览重绘 1–2ms，性能与 API 都没问题。**没有采用**的原因是它只覆盖
「折线 + 坐标轴 + 网格」这一层，真正贵的交互仍要自己写：

- 上方平移条：整条 30px 是命中靶，灵敏度只跟当前视窗跨度挂钩
- 总览定位器：视窗窄到 6px 时把「抓框」降级成「以点击点为中心跳转」
- Zoom Stack：连续滚轮 400ms 合并成一级，`Backspace` 逐级退回
- 双游标 A/B + Δt、5 通道共用时间轴、框选放大

用 uPlot 会变成 5 个同步实例 + 一层覆盖画布，代码不比单画布少。所以保留单 Canvas
（`src/content/argus-waveform-zoom/engine.ts`），React 只负责窗口 chrome、状态栏与指标卡；
图标、toast、快捷键照常引库。完整结论见该条目内的 `NOTES.md`。
