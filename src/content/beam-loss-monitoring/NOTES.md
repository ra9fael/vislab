# 束流损失监测：从探测信号到机器保护

14 页技术讲稿，以 `renderer: static` 接入。
发布源为 `public/notes/beam-loss-monitoring/index.html`，可以直接维护，
不依赖原稿、转换工具、Mermaid 运行库或字体 CDN。

## 定位

讲稿解释探测物理、前端调理、计数与积分、FPGA 流水线、联锁和停束验证。
HIAF 只作为公开装置背景；配套交互演示仍在 `demos/hiaf-beam-loss/`，不覆盖旧条目。

## 公开版处理

- 原始输入 `report/hiaf.html` 仅留本地，已精确加入 `.gitignore`，不参与构建或发布。
- 未保留个人身份、学籍、具体部门和课堂自我介绍，包括演讲备注中的相关内容。
- 未保留真实布点图、运行界面、设备照片、实测波形及其内嵌原始图片字节。
- 未保留部署数量、内部 HDL 文件名、寄存器标识、具体器件配置、光频编码参数及运维入口。
- 未保留无法在本次确认公开依据的验收、现场调试成果及响应时间结论。
- 以原创内联 SVG 说明概念拓扑和信号处理；点位全部虚构，波形为无工程单位的教学合成。
- 不用修改过的数字替代原实测值，不把教学示意描述为实际工程结果。
- 明确积分链路的线性与饱和边界，以及显示窗口和保护窗口的区别。
- 完整停束时间需包含执行机构与束流消失验证，不用不同测试边界的延迟直接相加作结论。

此处理范围仅针对新讲稿，不改动旧交互演示的内容和署名。

## 页面与离线版

保留深链接 `#slide-N`、键盘翻页、目录、演讲备注与全屏。
原照片放大功能因真实照片已移除而不再保留；SVG 在窄屏可横向滚动查看。
目录使用原生 `<dialog>`，原生管理焦点与 Esc 关闭；点击背景关闭为渐进增强。
不嵌入字库，使用系统中文无衬线字体与等宽字体回退，避免重新引入网络请求。

首页导航使用相对路径。HTTP 下的 `single/` 版返回站点首页，
`file://` 下隐藏首页入口、显示离线提示。
配套演示是独立页面，离线联动需要一并保留 `single/` 中 `notes/` 和 `demos/` 的目录结构。

## 验证与封面

`tests/e2e/beam-loss-monitoring.spec.ts` 覆盖所有页面、目录、备注、深链接、
相对导航、窄屏与离线零请求；`tests/e2e/site.spec.ts` 覆盖站点入口。
`scripts/oneoff/beam-loss-monitoring-preview.mjs` 从脱敏封面生成缩略图与全稿检查图。

```powershell
node scripts/oneoff/beam-loss-monitoring-preview.mjs
npm run verify
npx playwright test tests/e2e/beam-loss-monitoring.spec.ts tests/e2e/site.spec.ts tests/e2e/single.spec.ts
```
