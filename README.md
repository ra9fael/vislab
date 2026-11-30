# Vis Lab

专门存放**可视化 HTML 演示、浏览器幻灯片、技术教程**的静态仓库，用 GitHub Pages 以项目站点形式在线访问：

```
https://<username>.github.io/<repo>/
```

`username.github.io` 留给别的用途完全没问题 —— 每个账号只能有一个用户站点，但**项目站点数量不限**。代价只是多一层 `/<repo>/` 子路径，本仓库已按这个前提设计。

全站纯静态、零外部依赖、无构建步骤（可选）。所有资源使用**相对路径**，因此日后绑定自定义域名、URL 变回根路径时，一行代码都不用改。

---

## 快速上线（默认：分支模式）

> 解压 zip 得到 `vis-lab/` 目录，把它改名成你的仓库名（或把目录内文件 push 到仓库根目录）即可。

```bash
git init
git add -A && git commit -m "init vis-lab"
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

然后：**Settings → Pages → Build and deployment → Deploy from a branch → `main / (root)` → Save**。

一分钟后访问 `https://<user>.github.io/<repo>/`。仓库里已自带生成好的 `demos.json`，不需要跑任何构建。

> 分支模式的两个坑：用 `GITHUB_TOKEN` 推送的提交**不会触发 Pages 构建**（站点会静默停在旧版）；禁用仓库 Actions 会连发布一起断掉。仓库根目录的 `.nojekyll` 用来阻止 Jekyll 吞掉 `_` 开头的目录，别删。

## 可选：Actions 模式（自动生成索引）

如果你希望新增条目后首页卡片墙**自动**更新，改用 GitHub Actions 作为发布源：

1. Settings → Secrets and variables → **Actions** → Variables → 新建 `PAGES_MODE` = `actions`
2. Settings → Pages → Source 选 **GitHub Actions**
3. push 任意提交

`.github/workflows/deploy.yml` 会跑 `tools/build_index.py` 扫描所有 `meta.json`、检查根路径引用、把站点暂存到 `_site/`，再用 `upload-pages-artifact` + `deploy-pages` 发布。

未设置 `PAGES_MODE` 时整条流水线**跳过**，不会与默认的分支模式冲突。工作流里 `pages: write` 与 `id-token: write` 是部署必需的权限，缺了会在部署阶段报权限错。Action 版本会演进，最新以 [官方 starter workflows](https://github.com/actions/starter-workflows/tree/main/pages) 为准。

本地也可以随时手动重建索引：

```bash
python3 tools/build_index.py           # 生成 demos.json
python3 tools/build_index.py --check   # 只检查有没有 / 开头的资源引用
```

---

## 目录结构

```
<repo>/
├── index.html                      # 卡片墙首页，读 ./demos.json
├── demos.json                      # 索引（自带一份，Actions 模式会自动重建）
├── assets/
│   ├── site.css                    # 首页 / 教程共用样式
│   └── site.js                     # 卡片渲染、搜索、标签筛选
├── demos/
│   ├── argus-waveform-zoom/        # 波形缩放交互稿
│   │   ├── index.html              # 单文件、零依赖
│   │   ├── meta.json               # 标题 / 描述 / 标签 / 缩略图
│   │   └── preview.png
│   └── html-slides-101/            # 零依赖 HTML 幻灯片示例
├── tutorials/
│   └── github-pages-deploy/        # 部署与子路径陷阱教程
├── tools/build_index.py
├── .github/workflows/deploy.yml
├── CNAME.example
├── .nojekyll
└── README.md
```

### 新增一个条目

1. 在 `demos/` 或 `tutorials/` 下建一个目录，**目录内放 `index.html`**（用目录 URL 访问，不带文件名）
2. 写一份 `meta.json`：`kind`(`demo`/`tutorial`)、`slug`、`title`、`description`、`tags`、`date`、`preview`、`entry`
3. 放一张 `preview.png`（可选，没有则显示文字占位）
4. 跑一次 `python3 tools/build_index.py`（分支模式）或直接 push（Actions 模式）
5. `git push`

首页 `<script id="fallback-data">` 里有一份内嵌索引兜底，用 `file://` 双击打开首页时 `fetch` 会被 CORS 拦截，此时会自动读它。所以**手动加条目时记得同步更新这份内嵌数据**，`demos.json` 与它保持一致即可（脚本会打印两份清单方便核对）。

### 三类内容怎么放

| 类型 | 做法 |
|---|---|
| **HTML 演示** | 直接放单文件 `index.html`。依赖库全部 vendor 进目录，别挂 CDN —— 断网或被墙时页面就是一片空白 |
| **PPT** | 浏览器打不开 `.pptx`，访问只会触发**下载**。转成 reveal.js / Marp / Slidev 的 HTML（见 `demos/html-slides-101/`），或导出 PDF 用浏览器内置查看器。原始 `.pptx` 建议放 `src/` 存档，不作为线上交付物 |
| **教程** | 交付 HTML 最稳。纯静态模式下 `.md` 只是原样文本；只有分支模式的 Jekyll 才会自动渲染 Markdown |

### 相对路径铁律

```
✅ ./assets/site.css
✅ ../assets/logo.png
✅ ../../index.html
❌ /assets/site.css     ← 会跳到域名根，上线后 404
```

本地别用 `file://` 验证部署，起个静态服务器模拟子路径：

```bash
cd <repo 的父目录>
python3 -m http.server 8000
# 打开 http://localhost:8000/<repo>/
```

自定义域名：把 `CNAME.example` 改名为 `CNAME`、内容换成你的域名，DNS 侧配好解析即可。

---

## 波形稿这次修了什么

`demos/argus-waveform-zoom/` 相比初版有三处关键改动，针对「选择范围过小时总览条无法拖动」：

**1. 上方 Pan Bar（主平移控件）**

波形上沿新增一条 30px 的平移条，**整条都是拖拽靶**，两端各 24px 的 `«` `»` 做单视窗步进。灵敏度只跟当前视窗跨度挂钩（拖满一条 = 平移 2 个视窗），所以放大 2 倍还是 2000 倍，手感完全一致。中间的把手只做视觉反馈、不参与命中判定 —— 这就是把「视觉指示器」和「命中靶」解耦，从根上消灭 Fitts 定律失效。

**2. 底部总览条降级为定位器**

原实现把命中区绑在视窗框上：7 天缩到 30 秒时，框宽只剩 `0.05px`，两个 6px 手柄还重叠在一起，拖动必然被误判成「调跨度」。现在：

- 视窗框最小渲染 6px，另画一个恒定的**中心定位三角**
- 手柄命中区恒定 24px，且只在框宽 ≥ 48px 时启用，避免重叠
- 框宽 < 24px 时，任何点击/拖动一律「以该点为中心跳转」并连续跟随
- 框够宽时才恢复「抓框平移 / 拖两端调跨度」

**3. Zoom Stack**

每次显著放大前把父窗口压栈（连续滚轮 400ms 内合并为一级），`Backspace` 逐级退回，状态栏显示当前层级与父窗口跨度。深度缩放时平移条会标注「父窗口 X · 第 N 级」，给平移提供方向感 —— 这是逻辑分析仪处理深度缩放的常规做法。

其余能力保留：滚轮以光标为锚点缩放（实测漂移 < 0.1 秒）、拖拽平移、Shift 框选、双游标 Δt、5 通道块金字塔多分辨率包络渲染、预设跨度、锁定视图、重新采集数据。

**快捷键**：`滚轮` 缩放 · `拖拽` 平移 · `Shift+拖拽` 框选 · `双击` 全览 · `单击/右键` 游标 A/B · `+ −` 缩放 · `← →` 平移 · `Backspace` 逐级退回 · `F` 全览 · `0` 复位 · `Esc` 清游标。

---

## 配额与边界

源仓库建议 ≤ 1 GB、发布站点 ≤ 1 GB、带宽软限 100 GB/月、每小时 10 次构建（自定义 Actions 工作流不适用）、单次部署超 10 分钟超时。纯 HTML 站几乎碰不到，但别把大视频塞进来。

GitHub Free 要求仓库 public；即使升级到 Pro/Team 用私有仓库，**发布出来的站点依然全网公开**。别放 token、内部资料或未公开内容。官方也明确禁止把 Pages 当电商 / 商业 SaaS 主机或用于处理敏感交易。

完整的部署细节见在线教程页：`tutorials/github-pages-deploy/`。
