# Vis Lab

专门存放**可视化交互演示、浏览器幻灯片、技术教程**的静态站点，用 GitHub Pages 以项目站点形式在线访问：

```
https://<username>.github.io/<repo>/
```

`username.github.io` 留给别的用途完全没问题 —— 每个账号只能有一个用户站点，但**项目站点数量不限**。代价只是多一层 `/<repo>/` 子路径，本仓库已按这个前提设计。

**源码零 vendor、产物不请求未审核的外部资源。** 页面依赖全部由 npm 管理并在构建时打进产物；正式站点唯一例外是用于累计访客数的 Vercount，离线单文件不包含统计代码。这些规则都有 CI 断言兜底，见 [`docs/deps-policy.md`](docs/deps-policy.md)。

---

## 快速开始

```bash
npm ci
npm run dev          # http://localhost:5173
```

需要 Node ≥ 20.19。

**必须用服务器预览，别双击 `index.html`** —— 开发态是 Vite dev server。想验证真实部署形态（挂在子路径下）用：

```bash
npm run build:all
npm run preview:sub  # http://localhost:4173/vislab/
```

`preview:sub` 会把 `dist/` 挂在 `/vislab/` 下起一个静态服务器。**任何以 `/` 开头的资源引用会在这里立刻 404**，这是本地能复现「线上 404」的唯一可靠方式。别用 `file://` 验证部署。

## 常用命令

| 命令                         | 作用                                                                      |
| ---------------------------- | ------------------------------------------------------------------------- |
| `npm run dev`                | 开发服务器（先自动跑 `gen`）                                              |
| `npm run gen`                | 生成 MPA 入口壳（`demos/`、`tutorials/`、`notes/`）与 `public/demos.json` |
| `npm run build`              | 类型检查 + 构建站点 → `dist/`                                             |
| `npm run build:single`       | 逐条产出单文件 HTML → `dist/single/`                                      |
| `npm run build:all`          | 上面两个都跑（发布用的就是这条）                                          |
| `npm run preview:sub`        | 以 `/<repo>/` 子路径预览 `dist/`                                          |
| `npm run verify`             | 一条命令跑完类型/规范/单测/构建/产物体检                                  |
| `npm run add:page -- <html>` | 导入一个现成的独立 HTML 页面（拷贝 + 元数据 + 缩略图 + 索引）             |
| `npm run test` / `test:e2e`  | 单元测试 / Playwright 端到端（会自动先构建）                              |
| `npm run check:paths`        | 扫产物：根路径引用、外部资源引用                                          |
| `npm run check:bundle`       | 体积预算（单块 ≤ 250 KB gzip，全站 JS ≤ 700 KB）                          |
| `npm run analyze`            | 构建并产出 `dist/stats.html`（treemap，看谁在吃体积）                     |

## 目录结构

```
vislab/
├── index.html                  # 首页入口（3 行，交给 src/site）
├── src/
│   ├── site/                   # 首页：卡片墙、搜索、标签筛选
│   │   ├── registry.ts         #   ↑ 唯一的数据入口：直接 import 各条目的 meta.json
│   │   ├── components/         #   Header / Hero / Toolbar / CardWall / Card / Footer
│   │   └── hooks/              #   useEntriesFilter（搜索 + 标签，状态放 URL）
│   ├── shared/                 # 跨条目复用
│   │   ├── doc/                #   教程版式 DocLayout + 提示块 Callout
│   │   └── mini/theme.css      #   收窄范围的 Tailwind 入口（只给 mini-claude-code 用）
│   ├── content/<slug>/         # ★ 每个条目一个目录
│   │   ├── meta.json           #   唯一真源：标题 / 描述 / 标签 / 日期 / 渲染方式
│   │   ├── main.tsx            #   入口
│   │   ├── index.mdx           #   正文（教程类）
│   │   ├── preview.png         #   缩略图
│   │   └── NOTES.md            #   设计笔记（可选）
│   └── styles/                 # 设计令牌 tokens.css + 全局基础样式
├── build/                      # 构建期插件：MDX 管线、内容校验（zod 只在这里用）
├── scripts/                    # gen-shells / gen-index / build-single / serve-dist / 各类体检
├── public/                     # 原样拷贝到 dist：.nojekyll、demos.json
├── tests/e2e/                  # Playwright：子路径部署 + 单文件离线
├── docs/                       # 架构说明、依赖策略
├── tailwind.config.js          # Tailwind 只扫 mini-claude-code 两个目录
├── postcss.config.js
├── demos/<slug>/index.html     # 构建入口壳（gen-shells 生成，已 gitignore）
├── tutorials/<slug>/index.html # 同上
├── notes/<slug>/index.html     # 同上
└── dist/                       # 构建产物（已 gitignore）
```

架构决策与「为什么不用 SPA / 不用 reveal.js」的评估见 [`docs/architecture.md`](docs/architecture.md)。

## 新增一个条目

> 逐步操作手册已发布为站内教程：`tutorials/adding-a-tutorial/`
> （源码 [`src/content/adding-a-tutorial/index.mdx`](src/content/adding-a-tutorial/index.mdx)）。

1. 建目录 `src/content/<slug>/`
2. 写 `meta.json`：

   ```json
   {
     "kind": "demo",
     "title": "标题",
     "description": "一句话描述",
     "tags": ["Canvas", "交互"],
     "date": "2026-11-12",
     "preview": "preview.png"
   }
   ```

   `kind` 决定它进首页哪一组、以及公开 URL 前缀（`demo` → `demos/`，`tutorial` → `tutorials/`，`note` → `notes/`），三者的适用场景见下一节。
   `surface` 决定曝光档位：`card`（默认，卡片 + 索引）/ `index`（只进索引）/ `hidden`（只可直链）。

3. 写 `main.tsx`（React 入口）和页面本身；教程类可以只写 `index.mdx`
4. `npm run gen` —— 生成入口壳与索引，首页卡片墙自动收录
5. `git push`

字段写错、slug 撞车、缩略图丢失都会在 `npm run dev` / `build` 阶段直接报错并指出是哪一行，不用等上线后才发现首页少一张卡。

## 内容怎么放：先选 kind，再选形式

先选 `kind` —— 它只决定「进首页哪一组 + URL 前缀」，跟内容形式无关：

| kind       | URL 前缀     | 首页分组   | 适合                                       |
| ---------- | ------------ | ---------- | ------------------------------------------ |
| `demo`     | `demos/`     | 交互演示   | 能上手点的演示、工具、交互稿               |
| `tutorial` | `tutorials/` | 教程       | 一步步教人怎么做                           |
| `note`     | `notes/`     | 文章与记录 | 讲解文章、排障复盘、讲稿、随笔、一次性页面 |

`note` 组没有条目时首页不会渲染这一组（不会留一个空分组）。

再说形式：

| 类型                | 做法                                                                                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **HTML 演示**       | 放 `src/content/<slug>/`，写成 React + Canvas/SVG。依赖走 npm，构建时打进产物，**不要挂 CDN**                                                                                        |
| **PPT**             | 浏览器打不开 `.pptx`，访问只会触发**下载**。用仓库里的 deck 引擎写成 HTML 幻灯片，或导出 PDF 用浏览器内置查看器。原始 `.pptx` 放仓库存档即可，不作为线上交付物                       |
| **教程**            | 用 MDX 写（`index.mdx`），构建时编译成 HTML。代码块由 shiki 在构建期高亮，产物里没有高亮运行时                                                                                       |
| **整页应用**        | 自带布局的完整 React 应用（如 `mini-claude-code`），入口仍是 `main.tsx`；样式可以自带一套 Tailwind，配置里把 `content` 收窄到该目录即可                                              |
| **现成单文件 HTML** | `meta.json` 写 `"renderer": "static"`，页面放 `public/<dir>/<slug>/index.html`（`<dir>` 由 `kind` 决定），不经过 React 打包，原样复制进 `dist/`；不想上卡片就加 `"surface": "index"` |

`renderer=static` 的页面要求自身零外部请求（内联 CSS/JS），这样它天然就是单文件版 —— `build:single` 会原样复制到 `dist/single/`，并和其他条目一样做外链自检。改动这类条目的内容 = 直接替换那个 HTML 文件，不需要碰构建配置。

### 一条命令导入现成 HTML

手工步骤（建两个目录 + 拷文件 + 写 meta.json + 截缩略图 + `gen`）可以合并成：

```bash
npm run add:page -- "C:\Users\me\Downloads\复盘.html" --slug postmortem --title "一次线上故障复盘"
npm run add:page -- slides.html --slug my-deck --kind demo --preview-clip ".slide.active"
```

它会：按 `kind` 落盘到 `public/<dir>/<slug>/index.html`、写 `src/content/<slug>/meta.json`（`renderer=static`）、用 Playwright 截一张 16:9 缩略图、跑 `gen` —— 做完首页就能看见。

几条硬规矩它会提前替你守住：

- **非自包含就拒绝导入**：页面里有 `<script src="//cdn...">`、外链样式表、`url(https://...)`、`/assets/...` 这类引用，直接报错并列出具体位置（这些引用会让 `check:paths` 在 CI 里失败）
- slug 只能小写字母/数字/连字符，中文文件名必须显式传 `--slug`
- 已存在的编号默认不覆盖，要动就加 `--force`

`--help` 看全部参数；`--preview-clip <选择器>` 适合定尺舞台（幻灯片只截当前那一页），`--preview-size 1600x900` 适合内容比 1280 宽的页面。

每个条目除了常规产物，还会在 `dist/single/<dir>/<slug>/index.html` 得到一份**完全自包含**的单文件版：CSS/JS 全内联，拷到没网的电脑上双击即可用，适合外发和离线演讲。

## 相对路径铁律

```
✅ ./assets/x.css
✅ ../assets/x.png
✅ ../../index.html
❌ /assets/x.css     ← 会跳到域名根，上线后 404
❌ https://cdn…      ← 断网/被墙时页面一片空白
```

构建用 `base: './'`，产物里所有资源引用都是相对的。`npm run check:paths` 会扫一遍产物，
把两类引用都判红；CI 里跑。

## 部署

本站有构建步骤，所以用 **GitHub Actions** 作为发布源：

1. Settings → Pages → **Source 选 GitHub Actions**
2. push 到 `main`

`.github/workflows/deploy.yml` 会依次执行 `npm ci` → 类型检查 + 单测 → `npm run build:all` → 产物体检 → 上传 `dist/` → 发布。

> **为什么不用分支模式**：产物在 `dist/`，而分支模式只能发布仓库里的现有文件。把 `dist/` 提交进仓库会让每个 commit 都带一份构建结果，diff 全是噪音。另外用 `GITHUB_TOKEN` 推送的提交**不会触发** Pages 构建，站点会静默停在旧版 —— 这类坑的详细说明见在线教程页 `tutorials/github-pages-deploy/`。

自定义域名：把 `docs/CNAME.example` 复制成 `public/CNAME`，内容换成你的域名，DNS 侧配好解析。

## 迁移状态

从「AI 直接生成的大块 HTML」迁到 React + Vite + TypeScript，采用 strangler 模式：**每个 commit 站点都是可用的**，未迁移的条目先留在 `public/` 下原样提供。现在所有条目都已迁完，`public/` 只放 `.nojekyll` 与生成的 `demos.json`。

| 条目                               | 状态                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------ |
| `tutorials/github-pages-deploy`    | ✅ 已迁移（React + MDX）                                                                   |
| `demos/html-slides-101`            | ✅ 已迁移（React + MDX，shared deck 引擎，`fluid` 版式）                                   |
| `tutorials/winget-pkgs-contribute` | ✅ 已迁移（React + 双语 MDX，33 页共享 deck 引擎，中英文按需加载）                         |
| `demos/argus-waveform-zoom`        | ✅ 已迁移（React 外壳 + Canvas 引擎，交互行为逐条保留；uPlot 评估结论见条目内 `NOTES.md`） |
| `demos/mini-claude-code`           | ✅ 已并入（原独立教学仓库整体迁入，Tailwind 样式收窄到本条目）                             |
| `demos/mini-claude-code-slides`    | ✅ 已并入（8 页全屏幻灯片，第 5 页内嵌实验台）                                             |

基线快照：git tag `v0-vanilla`。

## 配额与边界

源仓库建议 ≤ 1 GB、发布站点 ≤ 1 GB、带宽软限 100 GB/月、每小时 10 次构建（自定义 Actions 工作流不适用）、单次部署超 10 分钟超时。纯 HTML 站几乎碰不到，但别把大视频塞进来。

GitHub Free 要求仓库 public；即使升级到 Pro/Team 用私有仓库，**发布出来的站点依然全网公开**。别放 token、内部资料或未公开内容。官方也明确禁止把 Pages 当电商 / 商业 SaaS 主机或用于处理敏感交易。
