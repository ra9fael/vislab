# 集成说明（Mini Claude Code）

这个条目不是从零写的，而是把一个**独立的教学仓库**整体并进来。这份笔记记录「从哪来、改了什么、维护时注意什么」，方便下次再搬类似的东西。

## 来源

- 原仓库：`mini-claude-code`（Vite + React 18 + Tailwind 3 + Zustand 的纯前端教学工程）
  —— **本地已删除，本目录是唯一副本**；原仓库的 6 条内核单测一并迁到了 `core.test.ts`
- 内容：三栏白盒透视界面 + 8 页全屏课堂幻灯片
- 并进 Vis Lab 的两个条目：

| 条目                            | 目录                                   | 线上地址                          |
| ------------------------------- | -------------------------------------- | --------------------------------- |
| 交互实验台                      | `src/content/mini-claude-code/`        | `/demos/mini-claude-code/`        |
| 课堂幻灯片（第 5 页内嵌实验台） | `src/content/mini-claude-code-slides/` | `/demos/mini-claude-code-slides/` |

## 目录结构

```
src/content/mini-claude-code/
├── meta.json            条目元数据（唯一真源）
├── main.tsx             入口：createRoot + import 共享的 Tailwind 主题
├── App.tsx              三栏布局
├── core/                与框架无关的 Agent 内核（循环、Context、Skill 注册表、类型）
├── adapters/            外部依赖的接口实现：虚拟文件系统、Mock LLM、BYOK LLM、内存版 MCP
├── store/               Zustand 状态（把内核接到 React 上）
├── components/          HeaderBar / ByokModal / chat / trace / inspector
└── assets/
    ├── workspace/       虚拟工作区初始文件（CLAUDE.md、AGENTS.md、order.py、test_order.py）
    └── skills/          Skill Markdown（bug-fix-sop、code-review）
```

`assets/**` 是用 `?raw` 直接读成字符串塞进上下文里的，**改这里就等于改演示内容**，不需要动代码。

## 迁移时做过的改动

1. **React 18 → 19**：只影响 `main.tsx`（`createRoot` 写法本来就兼容）。
2. **满足仓库的严格类型检查**：`verbatimModuleSyntax`（纯类型改成 `import type`）、
   `noUncheckedIndexedAccess`（索引访问补兜底）。
3. **移动端布局**：原版是 `h-screen overflow-hidden` 的三栏，手机上第二栏高度塌成 0。
   现在小屏改为纵向堆叠、页面可滚动，`lg` 以上才回到三栏定高。
4. **幻灯片定尺缩放**：按 1280×720 设计，窗口更小时整体等比缩小（`useStageScale`），
   和仓库里 `shared/deck` 的 `fixed` 模式一个思路 —— 宁可小，不出现滚动条、不裁切。
5. **条目互链**：实验台顶栏的「原理 PPT」指向 `../mini-claude-code-slides/index.html`，
   幻灯片的「全屏打开实验台」与第 5 页 iframe 指向 `../mini-claude-code/index.html`。
   用显式 `index.html` 而不是目录 URL，是为了 `dist/single/` 下用 `file://` 打开时也能跳转。
6. **Tailwind 收窄范围**：`tailwind.config.js` 的 `content` 只扫这两个目录，
   `src/shared/mini/theme.css` 只被它们的入口 import，站点其它页面不加载 preflight。
7. **修了一个构建期坑**：`@mdx-js/rollup` 默认把 `.md` 也当 MDX，且判断前会丢掉 `?raw`，
   导致 `assets/**/*.md?raw` 被编译成 React 组件。仓库的 MDX 插件已显式设 `include: /\.mdx$/`。
8. **保留原仓库的 6 条内核单测**：`core.test.ts` 覆盖 `@AGENTS.md` 解析、Skill 渐进加载、
   MCP JSON-RPC 握手、`/compact` 压缩边界、完整 Bug 修复循环不重复 `edit_file`。
   迁入时只改了 import 路径与 `noUncheckedIndexedAccess` 下的索引兜底，断言未放松。
   `npm test` 会一起跑（与 `build/` 下的内容校验测试并存）。

## 维护须知

- **没有任何外部请求**：Mock 模式完全离线；只有用户自己填了 API Key 切到 BYOK 模式，才会请求
  OpenAI / Gemini / Anthropic。Key 存在浏览器 `localStorage`，不上传、不进仓库。
- **删除条目**要连目录一起删：`src/content/mini-claude-code/` 与
  `src/content/mini-claude-code-slides/`；然后删掉 `demos/`、`tutorials/` 下生成的入口壳
  （`gen` 不会自动清理）。
- **幻灯片署名**：`presenter-config.ts` 里只有默认文案。姓名/学号等个人信息请写在本目录的
  `slides.config.local.json`（已在 `.gitignore` 里），格式见 `slides.config.example.json`。
  **不要提交真实学号** —— 这个仓库是公开的。
- **体积**：实验台 JS ~76 KB（gzip ~25 KB）、幻灯片 ~47 KB，单文件版分别 329 KB / 300 KB，
  都在 `check:bundle` 的预算内。
