# 依赖策略

> 一句话：**源码里不放依赖，全部走 npm；产物不请求未审核的外部资源。**
> 这两条都有 CI 断言兜底，不靠自觉。

## 硬规则

| 规则                                                            | 落地方式                                                                                      | 谁来拦                                                    |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `src/` 下不允许出现 `vendor/`、`third_party/`、`libs/` 之类目录 | 代码评审 + 目录约定                                                                           | 人                                                        |
| 第三方代码只经 `package.json` 引入                              | `import` 语句                                                                                 | eslint 的 `import/no-extraneous-dependencies`（后续可加） |
| 产物不得引用未批准的外部域名                                    | `npm run check:paths` 扫 `dist/**/*.html`、`*.css` 里的资源引用；仅允许 Vercount 访客计数入口 | CI                                                        |
| 产物不得引用以 `/` 开头的路径                                   | 同上（项目站点挂在 `/<repo>/` 下必 404）                                                      | CI                                                        |
| 单文件版必须零外部请求                                          | e2e 用 `file://` 打开，断言 `request` 事件里没有 `http(s)://`                                 | CI                                                        |
| 锁文件入库，CI 用 `npm ci`                                      | `package-lock.json` 提交                                                                      | 评审                                                      |
| 体积预算                                                        | `npm run check:bundle`：单块 gzip ≤ 250 KB，全站 JS gzip ≤ 700 KB                             | CI                                                        |
| 版本升级                                                        | `.github/dependabot.yml` 每周一提 PR，minor/patch 合成一组                                    | 自动                                                      |

## 为什么改掉了旧说法

旧 README 说「依赖库全部 vendor 进目录，别挂 CDN」，同时又宣称站点「零依赖」—— 这两句自相矛盾，而且 vendor 目录本身就是下一个维护黑洞（没有版本号、没有升级路径、没有安全通告）。

现在的说法是：

- **源码零 vendor** —— 你看不到任何第三方代码副本，`package.json` 就是依赖清单。
- **产物不请求未审核的外部资源** —— 构建时把依赖打进去；正式站点只为访客计数请求 Vercount，断网时主体内容仍可浏览。

页面主体无需外部依赖；访客计数作为明确例外，离线单文件版不加载统计代码。

## 访客计数例外

- 正式站点 HTML 声明 `https://events.vercount.one/js`，在统计脚本运行时统计 VisLab 各页面的累计浏览量与全站访客数。
- 仅当 hostname 为 `ra9fael.github.io` 且路径位于 `/vislab/` 下时才加载；开发预览不计数。
- 首页页脚展示全站累计访客数。Vercount 使用浏览器 Cookie（有效期一年）去重，因此数字是浏览器级近似值；清除 Cookie、换浏览器或屏蔽统计脚本会影响统计。
- Vercount 的 `site_uv` 按 hostname 聚合，而非 GitHub Pages 仓库路径；本加载器只从 `/vislab/` 上报，但若同一主机下其他项目也使用 Vercount，它们会共用全站 UV。
- `npm run check:paths` 只放行 HTML 中作为 `data-src` 声明的这一条 Vercount 脚本地址；其他外部资源仍然失败。
- Vercount 注入由 `npm run build` 在常规 MPA 产物上执行；`dist/single/` 随后单独构建，不含标记或加载器，且单文件 E2E 继续断言打开时没有网络请求。

## 单文件产物怎么保持零请求

`dist/single/<slug>/index.html` 由 `vite-plugin-singlefile` 产出：

- `cssCodeSplit: false` + `assetsInlineLimit: Infinity` → CSS、字体、图片全部内联成 data URI
- `output.inlineDynamicImports: true` → 不允许代码分割（单入口才成立）
- 逐条构建：一个条目一次 `vite build`，由 `scripts/build-single.mjs` 驱动
- 构建后自检：产物里不允许出现 `<script src>`、`<link rel="stylesheet">`、`url(//…)`、`@import`，违反直接判失败

## 选型原则

1. **能引库就引库**，不手写成熟轮子：动画用 `motion`、手势用 `@use-gesture/react`、快捷键用
   `react-hotkeys-hook`、代码高亮用 `shiki`、图标用 `lucide-react`、toast 用 `sonner`。
2. **但要看体积账**。为一个卡片列表的入场动画引 `motion`（独立打包实测约 50 KB gzip）不值，
   所以首页用 CSS animation；`motion` 只用在动画本身是功能的交互稿里。
3. **校验类库不进浏览器**。`zod` 完整 schema 约 91 KB gzip，只在构建期做 `meta.json` 校验。
4. **演示引擎不引库**。见 `docs/architecture.md` 里对 reveal.js / Slidev 的评估：这个 deck 需要的
   分组目录、步骤概览墙、双语切换、MPA 分包，恰好是两个库都不管的部分，引进来是打架不是省事。
5. **图表同理，看「省掉的是哪一层」**。Argus 页做过 uPlot spike：性能与 band 能力都够，但它只省
   坐标轴/网格，平移条、总览定位、Zoom Stack、双游标仍要自写，还会变成 5 个同步实例。结论与
   数据都在 `src/content/argus-waveform-zoom/NOTES.md`。
