import React, { useEffect, useState, useSyncExternalStore } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  ExternalLink,
  HeartHandshake,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plug,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import { PRESENTER_CONFIG } from './presenter-config';

interface SlideItem {
  id: number;
  tag: string;
  duration: string;
  title: string;
  render: () => React.ReactNode;
}

/**
 * 幻灯片按 1280×720 定尺设计。窗口比它小（手机、竖屏、投影分辨率不足）时整体等比缩小，
 * 而不是把内容挤到换行、溢出：演示时没人会去滚动 slide。
 */
const STAGE_WIDTH = 1280;
const STAGE_HEIGHT = 720;

function useStageScale(): number {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener('resize', onChange);
      return () => window.removeEventListener('resize', onChange);
    },
    () => Math.min(1, window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT),
    () => 1,
  );
}

/* ==================== P1: 抛出订单 Bug ==================== */
const Slide1Problem: React.FC = () => {
  const [tested, setTested] = useState(false);

  return (
    <div className="h-full max-w-6xl mx-auto flex flex-col justify-between py-2 gap-6">
      <div className="grid grid-cols-12 gap-8 items-center flex-1">
        <div className="col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-500/15 border border-rose-400/40 text-rose-300 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
            线上 Issue #402 · 围绕真实修复任务拆解 Agent 原理
          </div>
          <h2 className="text-5xl font-bold tracking-tight text-white leading-[1.18]">
            100 元商品打八折，
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400">
              程序却算成了 20 元
            </span>
          </h2>
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-indigo-500/30 text-sm text-slate-200 leading-relaxed shadow-lg shadow-indigo-950/30">
            <span className="text-indigo-300 font-mono font-semibold mr-2">User ›</span>
            「线上报了 Issue #402，商品打 8 折金额算错了，请按项目规范排查并修复。」
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            我们只给了 Agent 这一句话。今天用一个最小实现，把背后{' '}
            <strong className="text-slate-200">Model + Agent Harness</strong>{' '}
            的核心调度过程完整拆开。
          </p>
        </div>

        <div className="col-span-5 flex flex-col gap-3">
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-700/80 space-y-3 font-mono text-xs shadow-xl">
            <div className="flex items-center justify-between text-slate-400 border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
                <span className="ml-1 text-slate-300">order.py</span>
              </div>
              <span className="text-rose-400 text-[11px]">Line 10 · BUG</span>
            </div>
            <div className="space-y-1 text-[12px] leading-relaxed">
              <div className="flex gap-3 text-slate-400">
                <span className="w-4 text-right text-slate-600">1</span>
                <span>def calc_final_price(price, discount):</span>
              </div>
              <div className="flex gap-3 text-slate-500">
                <span className="w-4 text-right text-slate-600">2</span>
                <span> # discount=0.2 表示减免 20%，实付 80%</span>
              </div>
              <div className="flex gap-3 px-2 py-1 -mx-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-200">
                <span className="w-4 text-right text-rose-400">10</span>
                <span> return round(price * discount, 2)</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTested((v) => !v)}
              className="w-full mt-2 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-sans text-xs font-medium flex items-center justify-center gap-1.5 transition"
            >
              <Play className="w-3.5 h-3.5" />
              {tested ? '重置测试输出' : '运行 calc_final_price(100.0, 0.2)'}
            </button>

            {tested && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/50 text-rose-200 space-y-1 animate-slide-in">
                <div className="font-semibold text-rose-300">
                  FAILED test_order.py::test_discount
                </div>
                <div>AssertionError: assert 20.0 == 80.0</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 底部三问：填满视觉重心并引出后续章节 */}
      <div className="grid grid-cols-3 gap-4">
        {[
          {
            num: '01',
            q: '它怎么知道要读哪个文件？',
            hint: '循环 + Function Calling',
            cls: 'border-indigo-500/30',
          },
          {
            num: '02',
            q: '它怎么知道团队规范与排错流程？',
            hint: 'Context 拼装 + Skill 按需加载',
            cls: 'border-emerald-500/30',
          },
          {
            num: '03',
            q: '它怎么查 Issue 系统并确认修好？',
            hint: 'MCP 接口边界 + 回归验证',
            cls: 'border-amber-500/30',
          },
        ].map((item) => (
          <div
            key={item.num}
            className={`p-4 rounded-xl bg-slate-900/70 border ${item.cls} flex items-start gap-3`}
          >
            <span className="font-mono text-lg font-bold text-slate-600 leading-none">
              {item.num}
            </span>
            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-100">{item.q}</div>
              <div className="text-xs text-slate-400">{item.hint}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ==================== P2: 循环与 Function Calling ==================== */
const LOOP_STEPS = [
  {
    id: 0,
    label: '① Model 输出调用意图',
    direction: 'right' as const,
    activeNode: 'model' as const,
    payload: '{ "name": "read_file", "arguments": { "path": "order.py" } }',
    desc: '大模型本身没有手脚，从不直接执行代码；它只按工具定义输出结构化 JSON 意图。',
  },
  {
    id: 1,
    label: '② Harness 校验并执行',
    direction: 'none' as const,
    activeNode: 'harness' as const,
    payload: 'fs.readFile("order.py")  // 确定性宿主程序执行',
    desc: 'Agent Harness（宿主调度壳）校验参数、必要时触发人工审批，再真正调用本地工具。',
  },
  {
    id: 2,
    label: '③ 结果回传上下文',
    direction: 'left' as const,
    activeNode: 'harness' as const,
    payload: 'role: "tool" → "return round(price * discount, 2)"',
    desc: 'Harness 把工具返回的真实源码或 pytest 报错日志作为 tool 消息写回对话历史。',
  },
  {
    id: 3,
    label: '④ 下一轮推理直至收敛',
    direction: 'none' as const,
    activeNode: 'model' as const,
    payload: '无 toolCalls → 输出最终答复，退出 for 循环',
    desc: '模型带着最新观测结果继续决策（修改 → 回归测试），直到不再调用工具为止。',
  },
];

const Slide2Loop: React.FC = () => {
  const [stepIdx, setStepIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setStepIdx((i) => (i + 1) % LOOP_STEPS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const current = LOOP_STEPS[stepIdx];
  if (!current) return null;

  return (
    <div className="h-full max-w-6xl mx-auto flex flex-col justify-between py-2 gap-5">
      {/* 顶部交互控制条 */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {LOOP_STEPS.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => {
                setAutoPlay(false);
                setStepIdx(s.id);
              }}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
                stepIdx === s.id
                  ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setAutoPlay((v) => !v)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-xs text-slate-300 hover:text-white transition"
        >
          {autoPlay ? (
            <Pause className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <Play className="w-3.5 h-3.5 text-emerald-400" />
          )}
          {autoPlay ? '暂停演示' : '自动轮播'}
        </button>
      </div>

      {/* 中央动态闭环图 */}
      <div className="flex-1 grid grid-cols-11 gap-4 items-center">
        {/* 左侧节点：Model */}
        <div
          className={`col-span-4 p-6 rounded-2xl border transition-all duration-300 space-y-3 ${
            current.activeNode === 'model'
              ? 'bg-indigo-500/15 border-indigo-400 shadow-lg shadow-indigo-500/20 scale-[1.01]'
              : 'bg-slate-900/80 border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-mono uppercase text-indigo-300">
              <Bot className="w-4 h-4" /> Model（大模型）
            </span>
            <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 text-[10px] font-mono">
              推理决策大脑
            </span>
          </div>
          <h3 className="text-xl font-bold text-white">只输出文本 / JSON 意图</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            接收拼装好的上下文与工具清单，判断下一步该读文件、改代码、跑测试，还是直接回答。
          </p>
        </div>

        {/* 中间流动通道 */}
        <div className="col-span-3 flex flex-col items-center justify-center gap-4 px-2">
          {/* 上通道：Model -> Harness */}
          <div className="w-full space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono text-indigo-300">
              <span>Tool Call JSON</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden relative">
              {current.direction === 'right' && (
                <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-indigo-500 to-sky-400 animate-flow-right" />
              )}
            </div>
          </div>

          <div className="px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-[11px] font-mono text-slate-300">
            Function Calling
          </div>

          {/* 下通道：Harness -> Model */}
          <div className="w-full space-y-1">
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden relative">
              {current.direction === 'left' && (
                <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-emerald-400 to-sky-400 animate-flow-left" />
              )}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Tool Result (Observe)</span>
            </div>
          </div>
        </div>

        {/* 右侧节点：Agent Harness */}
        <div
          className={`col-span-4 p-6 rounded-2xl border transition-all duration-300 space-y-3 ${
            current.activeNode === 'harness'
              ? 'bg-sky-500/15 border-sky-400 shadow-lg shadow-sky-500/20 scale-[1.01]'
              : 'bg-slate-900/80 border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-mono uppercase text-sky-300">
              <Wrench className="w-4 h-4" /> Agent Harness（调度壳）
            </span>
            <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-200 text-[10px] font-mono">
              确定性工程代码
            </span>
          </div>
          <h3 className="text-xl font-bold text-white">执行工具并驱动循环</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            负责 <code className="font-mono text-sky-200">for</code> 循环、Context
            拼装、工具执行（读/改/测）、人工审批、MCP 通信与{' '}
            <code className="font-mono text-sky-200">/compact</code>。
          </p>
        </div>
      </div>

      {/* 当前步骤实时报文 + 一句话边界总结 */}
      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-7 p-4 rounded-xl bg-slate-900/90 border border-slate-700 space-y-1.5">
          <div className="text-xs font-semibold text-indigo-300">{current.label}</div>
          <div className="font-mono text-xs text-emerald-300 bg-slate-950 px-3 py-2 rounded-lg border border-slate-800">
            {current.payload}
          </div>
          <p className="text-xs text-slate-400">{current.desc}</p>
        </div>
        <div className="col-span-5 p-4 rounded-xl bg-indigo-500/10 border border-indigo-400/35 flex flex-col justify-center space-y-1.5">
          <div className="text-xs font-mono text-indigo-300 uppercase">一句话分清三者边界</div>
          <p className="text-sm text-slate-200 leading-relaxed">
            <strong className="text-white">Agent = Model + Agent Harness</strong>
            。模型负责决策，我们写的调度壳负责把决策变成现实动作。
          </p>
        </div>
      </div>
    </div>
  );
};

/* ==================== P3: Context 与 Skill ==================== */
const Slide3ContextSkill: React.FC = () => {
  const [skillLoaded, setSkillLoaded] = useState(false);
  const [hoveredLayer, setHoveredLayer] = useState<string | null>(null);

  const skillTokens = skillLoaded ? 420 : 65;
  const totalTokens = 1120 + skillTokens;

  const layers = [
    {
      id: 'system',
      name: 'System Prompt',
      desc: '角色设定与通用工作原则',
      color: 'bg-indigo-500',
      borderCls: 'border-indigo-400/70 bg-indigo-500/15',
      width: '14%',
      tok: '180',
    },
    {
      id: 'memory',
      name: 'CLAUDE.md → @AGENTS.md',
      desc: '自动展开团队规范（先复现再修、保留两位小数）',
      color: 'bg-violet-500',
      borderCls: 'border-violet-400/70 bg-violet-500/15',
      width: '20%',
      tok: '260',
    },
    {
      id: 'skills',
      name: skillLoaded ? 'Skills 目录 + bug-fix-sop 全文' : 'Skills 轻量目录索引',
      desc: skillLoaded ? '已按需注入完整操作手册正文！' : '仅放名称 + 触发条件，极省 Token',
      color: 'bg-emerald-500',
      borderCls: 'border-emerald-400/70 bg-emerald-500/15',
      width: skillLoaded ? '24%' : '6%',
      tok: String(skillTokens),
      highlight: skillLoaded,
    },
    {
      id: 'tools',
      name: 'Tools Schema',
      desc: '内置工具 + MCP 外部工具参数定义',
      color: 'bg-amber-500',
      borderCls: 'border-amber-400/70 bg-amber-500/15',
      width: '18%',
      tok: '340',
    },
    {
      id: 'history',
      name: '对话与工具历史',
      desc: '随循环推进不断累积的主体部分',
      color: 'bg-sky-500',
      borderCls: 'border-sky-400/70 bg-sky-500/15',
      width: undefined,
      tok: '340+',
    },
  ];

  return (
    <div className="h-full max-w-6xl mx-auto grid grid-cols-12 gap-6 items-stretch py-2">
      {/* 左侧：Context 构成（进度条与下方卡片双向 hover 高亮） */}
      <div className="col-span-6 p-6 rounded-2xl bg-slate-900/85 border border-slate-800 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-violet-300">
              <Layers className="w-3.5 h-3.5" /> Context · 每次请求拼装的上下文
            </span>
            <span className="text-xs font-mono text-slate-400">~{totalTokens} Tokens</span>
          </div>
          <h3 className="text-xl font-bold text-white">项目规范自动展开进上下文</h3>
          <p className="text-xs text-slate-400">
            模型没有持久记忆，每轮由 Harness 将以下 5 层拼装为完整输入：
          </p>
        </div>

        {/* 比例条（hover 联动高亮下方对应卡片） */}
        <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden flex">
          {layers.map((b) => {
            const isHovered = hoveredLayer === b.id;
            const isDimmed = hoveredLayer !== null && !isHovered;
            return (
              <div
                key={b.id}
                onMouseEnter={() => setHoveredLayer(b.id)}
                onMouseLeave={() => setHoveredLayer(null)}
                style={b.width ? { width: b.width } : undefined}
                title={`${b.name}: ${b.tok} tok`}
                className={`h-full cursor-pointer transition-all duration-300 ${b.color} ${
                  b.width ? '' : 'flex-1'
                } ${isDimmed ? 'opacity-30' : 'opacity-100'} ${isHovered ? 'brightness-125' : ''}`}
              />
            );
          })}
        </div>

        <div className="space-y-2 text-xs flex-1 flex flex-col justify-center">
          {layers.map((b) => {
            const isHovered = hoveredLayer === b.id;
            const isDimmed = hoveredLayer !== null && !isHovered;
            return (
              <div
                key={b.id}
                onMouseEnter={() => setHoveredLayer(b.id)}
                onMouseLeave={() => setHoveredLayer(null)}
                className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-all duration-200 cursor-pointer ${
                  isHovered
                    ? `${b.borderCls} scale-[1.01] shadow-md`
                    : b.highlight
                      ? 'bg-emerald-500/15 border-emerald-400/60'
                      : 'bg-slate-950/90 border-slate-800 hover:border-slate-700'
                } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${b.color}`} />
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100 truncate">{b.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">{b.desc}</div>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">{b.tok} tok</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 右侧：Skill 两阶段加载交互模拟 */}
      <div className="col-span-6 p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300">
              <BookOpen className="w-3.5 h-3.5" /> Skill · 可按需读取的操作手册
            </span>
            <button
              type="button"
              onClick={() => setSkillLoaded((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition flex items-center gap-1.5 ${
                skillLoaded
                  ? 'bg-slate-900 border-slate-600 text-slate-200 hover:bg-slate-800'
                  : 'bg-emerald-600 border-emerald-400 text-white hover:bg-emerald-500'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {skillLoaded ? '还原为启动状态' : '模拟调用 load_skill("bug-fix-sop")'}
            </button>
          </div>
          <h3 className="text-xl font-bold text-white">两阶段渐进式加载</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            把流程、约束和参考资料封装成操作手册（也可附带脚本），启动只给目录，命中场景再读全文，既省
            Token 又减少指令冲突。
          </p>
        </div>

        <div className="space-y-3 flex-1 flex flex-col justify-center">
          {/* bug-fix-sop 卡片 */}
          <div
            className={`p-4 rounded-xl border transition-all duration-300 space-y-2 ${
              skillLoaded
                ? 'bg-slate-950 border-emerald-400 shadow-lg shadow-emerald-950/50'
                : 'bg-slate-950/80 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="font-semibold text-emerald-300">bug-fix-sop</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] ${
                  skillLoaded
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {skillLoaded ? '● 阶段二：正文已注入上下文 (+355 tok)' : '○ 阶段一：仅摘要在目录中'}
              </span>
            </div>
            <div className="text-xs text-slate-400">
              description: 当用户要求排查或修复代码 Bug、处理线上 Issue 故障时加载。
            </div>
            {skillLoaded && (
              <div className="mt-2 p-3 rounded-lg bg-emerald-950/40 border border-emerald-500/30 font-mono text-[11px] text-emerald-100 space-y-1 animate-slide-in">
                <div>1. 若有 Issue 编号，优先通过 MCP 查询缺陷详情</div>
                <div>2. read_file 阅读源码 + run_test 复现失败</div>
                <div>3. edit_file 仅做最小化根因修复</div>
                <div>4. 再次 run_test 验证通过并更新 Issue 状态</div>
              </div>
            )}
          </div>

          {/* code-review 卡片（始终休眠对比） */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1.5 opacity-75">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="font-semibold text-slate-300">code-review</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-400">
                ○ 全程休眠（0 正文开销）
              </span>
            </div>
            <div className="text-xs text-slate-500">
              description: 当需要审查 PR、检查安全漏洞与代码风格时加载。
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== P4: MCP 外部接口边界 ==================== */
const MCP_STAGES = [
  {
    id: 'init',
    label: '1. initialize',
    leftFlow: 'none' as const,
    rightFlow: 'both' as const,
    title: 'Client ↔ Server 建立标准连接',
    detail: 'Agent Harness 作为 MCP Client，与 Issue 系统 MCP Server 完成 JSON-RPC 2.0 握手。',
    snippet:
      'Client → Server: { "method": "initialize" }  ⇄  Server: { "serverInfo": "issue_tracker" }',
  },
  {
    id: 'list',
    label: '2. tools/list',
    leftFlow: 'none' as const,
    rightFlow: 'right' as const,
    title: 'Client 主动发现外部工具清单',
    detail:
      'Client 发起 tools/list，Server 返回 query_issue_db / update_issue_status；Harness 将其转为模型的 Tool Schema。',
    snippet: 'Client → Server: { "method": "tools/list" }  →  Server 返回 2 个外部工具定义',
  },
  {
    id: 'call',
    label: '3. tools/call',
    leftFlow: 'both' as const,
    rightFlow: 'both' as const,
    title: '模型提调用 → Harness 转为 MCP tools/call',
    detail:
      '模型发出 Function Call 请求，Harness 转换为标准 MCP tools/call 发给 Server，再把结果喂回模型。',
    snippet:
      'Model FC → Harness 转换 → Server: tools/call("query_issue_db", { issue_id: "402" }) → 回传 Model',
  },
];

const Slide4Mcp: React.FC = () => {
  const [stageIdx, setStageIdx] = useState(1);
  const stage = MCP_STAGES[stageIdx];
  if (!stage) return null;

  return (
    <div className="h-full max-w-6xl mx-auto flex flex-col justify-between py-2 gap-5">
      {/* 阶段选择按钮 */}
      <div className="flex items-center justify-center gap-3">
        {MCP_STAGES.map((s, idx) => (
          <button
            type="button"
            key={s.id}
            onClick={() => setStageIdx(idx)}
            className={`px-4 py-2 rounded-xl border font-mono text-xs font-semibold transition ${
              stageIdx === idx
                ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-md shadow-amber-950/40'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* 三节点横向边界图 */}
      <div className="flex-1 grid grid-cols-11 gap-3 items-center">
        {/* Node 1: Model */}
        <div
          className={`col-span-3 p-5 rounded-2xl border transition-all space-y-2 ${
            stage.leftFlow !== 'none'
              ? 'bg-indigo-500/15 border-indigo-400'
              : 'bg-slate-900/70 border-slate-800 opacity-75'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-mono text-indigo-300">
            <Bot className="w-4 h-4" /> Model
          </div>
          <div className="text-base font-bold text-white">大模型</div>
          <p className="text-xs text-slate-400">
            只认识统一的 Tool Schema，完全不关心工具在本地还是在远端 MCP Server。
          </p>
        </div>

        {/* Edge 1: Function Calling */}
        <div className="col-span-1 flex flex-col items-center gap-1.5">
          <span className="text-[10px] font-mono text-indigo-300 text-center">
            Function Calling
          </span>
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
            {stage.leftFlow !== 'none' && (
              <div className="h-full w-1/2 rounded-full bg-indigo-400 animate-flow-right" />
            )}
          </div>
        </div>

        {/* Node 2: Harness (MCP Client) */}
        <div className="col-span-3 p-5 rounded-2xl bg-sky-500/15 border border-sky-400/70 space-y-2 shadow-lg shadow-sky-950/30">
          <div className="flex items-center gap-2 text-xs font-mono text-sky-300">
            <Cpu className="w-4 h-4" /> Agent Harness
          </div>
          <div className="text-base font-bold text-white">MCP Client（转换层）</div>
          <p className="text-xs text-slate-300">
            启动时拉取外部工具转成 Schema；运行时把模型的调用转换成 MCP{' '}
            <code className="font-mono text-sky-200">tools/call</code>。
          </p>
        </div>

        {/* Edge 2: MCP JSON-RPC */}
        <div className="col-span-1 flex flex-col items-center gap-1.5">
          <span className="text-[10px] font-mono text-amber-300 text-center">MCP JSON-RPC</span>
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full w-1/2 rounded-full bg-amber-400 animate-flow-right" />
          </div>
        </div>

        {/* Node 3: MCP Server */}
        <div className="col-span-3 p-5 rounded-2xl bg-amber-500/10 border border-amber-400/60 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono text-amber-300">
            <Plug className="w-4 h-4" /> MCP Server
          </div>
          <div className="text-base font-bold text-white">Issue 系统服务</div>
          <p className="text-xs text-slate-300">
            对外暴露 <code className="font-mono text-amber-200">query_issue_db</code> 与{' '}
            <code className="font-mono text-amber-200">update_issue_status</code>，换任何 Agent
            都能即插即用。
          </p>
        </div>
      </div>

      {/* 底部当前步骤说明 + 边界一句话 */}
      <div className="space-y-3">
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-700 space-y-1.5">
          <div className="text-sm font-semibold text-amber-300">{stage.title}</div>
          <p className="text-xs text-slate-300">{stage.detail}</p>
          <div className="font-mono text-xs text-slate-200 bg-slate-950 px-3 py-2 rounded-lg border border-slate-800">
            {stage.snippet}
          </div>
        </div>
        <div className="px-4 py-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-300 text-center">
          <strong className="text-white">只记一条边界：</strong>
          Function Calling 是「模型 ↔ Harness」怎么提调用；MCP 是「Harness ↔
          外部系统」怎么统一对接。
        </div>
      </div>
    </div>
  );
};

/* ==================== P5: 完整修复演示 ==================== */
const Slide5Demo: React.FC = () => {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const stops = [
    {
      id: 1,
      text: '① 工具调用与返回（Skill + MCP）',
      cls: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
    },
    { id: 2, text: '② 失败测试与审批改代码', cls: 'text-sky-300 border-sky-500/40 bg-sky-500/10' },
    {
      id: 3,
      text: '③ 回归通过与更新 Issue',
      cls: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
    },
  ];

  return (
    <div className="flex flex-col h-full gap-2.5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 text-slate-300 font-mono">
            模拟模型 + 虚拟工作区
          </span>
          {stops.map((s) => (
            <button
              type="button"
              key={s.id}
              onClick={() => setChecked((prev) => ({ ...prev, [s.id]: !prev[s.id] }))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition ${
                checked[s.id]
                  ? 'opacity-50 line-through border-slate-700 bg-slate-900 text-slate-400'
                  : s.cls
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              {s.text}
            </button>
          ))}
        </div>
        <a
          href="../mini-claude-code/index.html"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1 px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium shrink-0 transition"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          全屏打开实验台
        </a>
      </div>
      <div className="flex-1 rounded-xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl">
        <iframe
          src="../mini-claude-code/index.html"
          title="Mini Claude Code Live Demo"
          className="w-full h-full border-0"
        />
      </div>
    </div>
  );
};

/* ==================== P6: 上下文压缩 (/compact) ==================== */
const COMPACT_BEFORE_ITEMS = [
  {
    id: 'user',
    role: 'USER',
    summary: '线上报了 Issue #402，商品打 8 折金额算错了...',
    tokens: 90,
    color: '#6366f1',
    roleCls: 'text-indigo-300',
    borderCls: 'border-indigo-400/70 bg-indigo-500/15',
    detail: '线上报了 Issue #402，商品打 8 折金额算错了，请按项目规范排查并修复。',
  },
  {
    id: 'skill',
    role: 'TOOL · load_skill',
    summary: '完整 bug-fix-sop.md 操作手册',
    tokens: 420,
    color: '#10b981',
    roleCls: 'text-emerald-300',
    borderCls: 'border-emerald-400/70 bg-emerald-500/15',
    detail:
      '# Bug 排查与修复标准流程 (SOP)\n1. 若存在 Issue 编号，优先调用 MCP 查询缺陷详情。\n2. read_file 阅读源码 + run_test 复现失败。\n3. edit_file 仅修改根因代码。\n4. 再次 run_test 确认全部通过，并同步更新 Issue 状态。',
  },
  {
    id: 'mcp_query',
    role: 'TOOL · query_issue_db',
    summary: 'Issue #402 完整 JSON 详情与复现条件',
    tokens: 280,
    color: '#f59e0b',
    roleCls: 'text-amber-300',
    borderCls: 'border-amber-400/70 bg-amber-500/15',
    detail:
      '{\n  "id": "402",\n  "severity": "P1-High",\n  "status": "OPEN",\n  "repro": "calc_final_price(100.0, 0.2) 返回 20.0，预期 80.0"\n}',
  },
  {
    id: 'read_test',
    role: 'TOOL · read_file + run_test',
    summary: 'order.py 源码 + pytest 失败堆栈日志',
    tokens: 680,
    color: '#0ea5e9',
    roleCls: 'text-sky-300',
    borderCls: 'border-sky-400/70 bg-sky-500/15',
    detail:
      'order.py:10  return round(price * discount, 2)\n\n$ pytest -v test_order.py\nFAILED test_discount_20_percent\nAssertionError: assert 20.0 == 80.0',
  },
  {
    id: 'edit',
    role: 'TOOL · edit_file',
    summary: 'OK: price * discount → price * (1 - discount)',
    tokens: 260,
    color: '#8b5cf6',
    roleCls: 'text-violet-300',
    borderCls: 'border-violet-400/70 bg-violet-500/15',
    detail:
      'OK: 已成功更新 order.py（替换 1 处代码片段）。\n- return round(price * discount, 2)\n+ return round(price * (1 - discount), 2)',
  },
  {
    id: 'verify',
    role: 'ASSISTANT + TOOL',
    summary: '回归测试 2 passed → 更新 Issue #402 为 RESOLVED',
    tokens: 410,
    color: '#14b8a6',
    roleCls: 'text-teal-300',
    borderCls: 'border-teal-400/70 bg-teal-500/15',
    detail:
      '$ pytest -v test_order.py -> 2 passed in 0.04s\nMCP tools/call update_issue_status(issue_id="402", status="RESOLVED") -> OK',
  },
];

const COMPACT_AFTER_ITEMS = [
  {
    id: 'summary',
    role: 'COMPACT SUMMARY',
    summary: '结构化交接摘要（替代 5 条早期消息）',
    tokens: 330,
    color: '#f59e0b',
    roleCls: 'text-amber-300',
    borderCls: 'border-amber-400/70 bg-amber-500/15',
    detail:
      '【/compact 上下文交接摘要】\n- 核心目标：修复 Issue #402（商品打 8 折算成 20 元）\n- 已修改内容：order.py 修正为 price * (1 - discount)\n- 最近测试结果：已通过（2 passed）\n- 剩余任务：全部修复与验证已完成，向用户汇总结果',
  },
  {
    id: 'recent',
    role: 'RECENT TURN',
    summary: '保留最近完整交互回合（协议安全）',
    tokens: 410,
    color: '#10b981',
    roleCls: 'text-emerald-300',
    borderCls: 'border-emerald-400/70 bg-emerald-500/15',
    detail:
      '完整保留末尾 assistant(toolCalls) 与其对应的 tool 返回，避免拆散配对导致真实大模型 API 报 400。',
  },
];

const Slide6Compact: React.FC = () => {
  const [compacted, setCompacted] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const maxTokens = 2400;
  const items = compacted ? COMPACT_AFTER_ITEMS : COMPACT_BEFORE_ITEMS;
  const totalTokens = items.reduce((sum, item) => sum + item.tokens, 0);
  const pct = Math.round((totalTokens / maxTokens) * 100);

  const toggleItem = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="h-full max-w-6xl mx-auto flex flex-col justify-between py-2 gap-4">
      {/* 顶部实时分段水位条（支持占比展示与 hover 联动高亮） */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-6">
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-300 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-violet-400" />
                模拟上下文窗口水位（悬停分段联动高亮下方消息）
              </span>
              <span
                className={compacted ? 'text-emerald-300 font-bold' : 'text-rose-400 font-bold'}
              >
                {totalTokens} / {maxTokens} Tokens ({pct}%)
                {compacted ? ' · 净节省 65%！' : ' · 逼近上限'}
              </span>
            </div>

            {/* 分段堆叠进度条 */}
            <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden flex">
              {items.map((item) => {
                const widthPct = Math.min(100, (item.tokens / maxTokens) * 100);
                const sharePct = Math.round((item.tokens / totalTokens) * 100);
                const isHovered = hoveredId === item.id;
                const isDimmed = hoveredId !== null && !isHovered;
                return (
                  <button
                    type="button"
                    key={item.id}
                    onMouseEnter={() => setHoveredId(item.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => toggleItem(item.id)}
                    style={{ width: `${widthPct}%`, backgroundColor: item.color }}
                    title={`${item.role}: ${item.tokens} tok (${sharePct}%)`}
                    className={`h-full cursor-pointer transition-all duration-300 focus:outline-none ${
                      isDimmed ? 'opacity-30' : 'opacity-100'
                    } ${isHovered ? 'brightness-125' : ''}`}
                  />
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCompacted((v) => !v);
              setHoveredId(null);
            }}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition shrink-0 ${
              compacted
                ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                : 'bg-amber-500 hover:bg-amber-400 border-amber-300 text-slate-950'
            }`}
          >
            <Minimize2 className="w-3.5 h-3.5" />
            {compacted ? '还原压缩前状态' : '点击体验 /compact 压缩'}
          </button>
        </div>

        {/* 图例（与进度条及卡片三方联动） */}
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => {
            const sharePct = Math.round((item.tokens / totalTokens) * 100);
            const isHovered = hoveredId === item.id;
            return (
              <button
                type="button"
                key={item.id}
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => toggleItem(item.id)}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] font-mono transition ${
                  isHovered
                    ? 'bg-slate-800 border-slate-500 text-white'
                    : 'bg-transparent border-transparent text-slate-400 hover:bg-slate-800/70'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.role}</span>
                <span className="text-slate-500">
                  {item.tokens} tok ({sharePct}%)
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 主体：左 4 项必留状态 + 右可展开嵌套消息卡片 */}
      <div className="flex-1 min-h-0 grid grid-cols-12 gap-6 items-stretch">
        <div className="col-span-5 p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="text-xs font-mono text-rose-300">为什么不能简单截断头部？</div>
            <h3 className="text-xl font-bold text-white">压缩后必须留下的 4 项信息</h3>
            <ul className="space-y-2.5 text-sm text-slate-200 pt-1">
              {[
                ['1. 核心目标', '最初要修复 Issue #402 的业务要求'],
                ['2. 已修改内容', 'order.py 已改动，避免压缩后重复修改'],
                ['3. 最近测试结果', 'pytest 是否已复现失败或回归通过'],
                ['4. 剩余任务', '还差哪些步骤才能收尾交付'],
              ].map(([k, v]) => (
                <li key={k} className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
                  <div className="font-semibold text-white text-xs">{k}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{v}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="col-span-7 p-6 rounded-2xl bg-slate-900/85 border border-slate-800 flex flex-col gap-3 min-h-0">
          <div className="flex items-center justify-between shrink-0">
            <h3 className="text-base font-bold text-white">
              {compacted
                ? '压缩后：1 条结构化交接摘要 + 完整末尾回合'
                : '压缩前：6 条膨胀的历史消息与冗长日志'}
            </h3>
            <span className="text-[11px] font-mono text-slate-400">点击卡片可展开详情</span>
          </div>

          <div className="space-y-2 font-mono text-xs flex-1 overflow-y-auto pr-0.5">
            {items.map((item) => {
              const isOpen = Boolean(expandedIds[item.id]);
              const isHovered = hoveredId === item.id;
              const isDimmed = hoveredId !== null && !isHovered;
              const sharePct = Math.round((item.tokens / totalTokens) * 100);
              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`rounded-xl border overflow-hidden transition-all duration-200 ${
                    isHovered ? item.borderCls : 'bg-slate-950 border-slate-800'
                  } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-900/60 transition"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      )}
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className={`text-[10px] font-semibold shrink-0 ${item.roleCls}`}>
                        {item.role}
                      </span>
                      <span className="text-slate-400 truncate">{item.summary}</span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 shrink-0">
                      {item.tokens} tok · {sharePct}%
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-3.5 pb-3 pt-2 border-t border-slate-800/80 bg-slate-950/90 animate-slide-in">
                      <pre className="text-[11px] text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                        {item.detail}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== P7: 回到循环代码与练习 ==================== */
const CORE_LOOP_LINES = [
  'async function runAgent(userInput: string) {',
  "  context.add({ role: 'user', content: userInput });",
  '',
  '  for (let step = 1; step <= MAX_STEPS; step++) {',
  '    // 1. 拼装上下文（System + CLAUDE.md→@AGENTS.md + Skills目录 + Tools）',
  '    const snapshot = context.buildSnapshot(fs, skills.index(), allTools);',
  '',
  '    // 2. 调用 Model：只输出“工具调用意图”或“最终答复”',
  '    const res = await llm.chat(snapshot.system, context.messages(), allTools);',
  '    if (!res.toolCalls?.length) return res.content;',
  '',
  '    // 3. Agent Harness 执行工具（内置 read/edit/test、load_skill、MCP）',
  '    for (const call of res.toolCalls) {',
  '      const obs = await executeTool(call);',
  "      context.add({ role: 'tool', toolCallId: call.id, toolName: call.name, content: obs });",
  '    }',
  '  }',
  '}',
];

const CODE_GROUPS = [
  {
    id: 'loop',
    label: '核心调度循环',
    lines: [4, 10, 14, 15],
    desc: '默认高亮：整个 Agent Harness 最关键的 4 行——循环上限、收敛退出、执行工具、写回结果。',
  },
  {
    id: 'context',
    label: '1. Context 拼装',
    lines: [2, 5, 6],
    desc: '每轮动态拼装 System、自动展开 @AGENTS.md、Skills 目录摘要与全部工具定义。',
  },
  {
    id: 'model',
    label: '2. Model 推理决策',
    lines: [8, 9, 10],
    desc: '大模型只做决策：返回 toolCalls 继续循环，或直接返回 content 收敛结束。',
  },
  {
    id: 'harness',
    label: '3. Harness 执行与回写',
    lines: [12, 13, 14, 15],
    desc: '确定性宿主代码路由执行内置工具、load_skill 与 MCP tools/call，再写回上下文。',
  },
];

const Slide7Code: React.FC = () => {
  const [activeGroupId, setActiveGroupId] = useState<string>('loop');
  const activeGroup = CODE_GROUPS.find((g) => g.id === activeGroupId) ?? CODE_GROUPS[0];
  if (!activeGroup) return null;

  return (
    <div className="h-full max-w-6xl mx-auto grid grid-cols-12 gap-6 items-center py-2">
      {/* 左侧：带行号与重点行高亮的代码卡片 */}
      <div className="col-span-7 flex flex-col gap-3">
        <div className="rounded-2xl bg-slate-900 border border-slate-700 overflow-hidden shadow-2xl">
          <div className="px-4 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between text-xs font-mono">
            <span className="flex items-center gap-2 text-slate-300">
              <Terminal className="w-3.5 h-3.5 text-indigo-400" />
              src/content/mini-claude-code/core/agent-loop.ts（精简骨架）
            </span>
            <span className="text-indigo-300">{activeGroup.label}</span>
          </div>
          <pre className="p-4 font-mono text-[12px] leading-relaxed overflow-x-auto">
            {CORE_LOOP_LINES.map((line, idx) => {
              const lineNo = idx + 1;
              const isHighlighted = activeGroup.lines.includes(lineNo);
              const prevHighlighted = activeGroup.lines.includes(lineNo - 1);
              const nextHighlighted = activeGroup.lines.includes(lineNo + 1);
              const radiusCls = isHighlighted
                ? `${!prevHighlighted ? 'rounded-tr' : ''} ${!nextHighlighted ? 'rounded-br' : ''}`
                : '';
              return (
                <div
                  key={lineNo}
                  className={`flex gap-3 px-2 -mx-2 transition-colors duration-200 ${radiusCls} ${
                    isHighlighted
                      ? 'bg-indigo-500/20 border-l-2 border-indigo-400 text-white font-medium'
                      : 'text-slate-400/85 border-l-2 border-transparent'
                  }`}
                >
                  <span
                    className={`w-5 text-right select-none shrink-0 ${
                      isHighlighted ? 'text-indigo-300' : 'text-slate-600'
                    }`}
                  >
                    {lineNo}
                  </span>
                  <span className="whitespace-pre">{line || ' '}</span>
                </div>
              );
            })}
          </pre>
        </div>

        {/* 联动高亮控制条 */}
        <div className="flex items-center gap-2 flex-wrap">
          {CODE_GROUPS.map((g) => (
            <button
              type="button"
              key={g.id}
              onClick={() => setActiveGroupId(g.id)}
              onMouseEnter={() => setActiveGroupId(g.id)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
                activeGroupId === g.id
                  ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* 右侧：边界总结 + 联动解释 + 课后练习 */}
      <div className="col-span-5 flex flex-col gap-3.5 text-sm">
        <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-400/40 space-y-1.5">
          <div className="font-semibold text-indigo-300 text-xs font-mono">当前高亮说明</div>
          <p className="text-xs text-slate-200 leading-relaxed">{activeGroup.desc}</p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
          <div className="font-semibold text-white">Agent = Model + Agent Harness</div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Model 负责每一步决策；而左侧 20 行循环、Context 拼装、Skill、MCP、审批和{' '}
            <code className="font-mono text-slate-300">/compact</code>，本质上都是确定性的{' '}
            <strong className="text-slate-200">Agent Harness</strong> 工程代码（
            <code className="font-mono text-slate-300">
              src/content/mini-claude-code/core/
            </code> +{' '}
            <code className="font-mono text-slate-300">src/content/mini-claude-code/adapters/</code>
            ）。
          </p>
        </div>

        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/35 space-y-2">
          <div className="font-semibold text-emerald-300">更进一步</div>
          <p className="text-xs text-emerald-100/85 leading-relaxed">
            1. 在 <code className="font-mono">assets/skills/</code> 新增一个自己的 Skill Markdown。
            <br />
            2. 切换右上角 <strong>BYOK 真机模式</strong>，填入自己的 API Key，实测一次真实模型调度。
          </p>
          <div className="pt-1">
            <a
              href="../mini-claude-code/index.html"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition"
            >
              打开 Mini Claude Code 实验台 →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== P8: 致谢与 Q&A ==================== */
const Slide8Thanks: React.FC = () => {
  const { authorName, studentId, affiliation, thanksSubtitle } = PRESENTER_CONFIG;
  const hasIdentity = Boolean(authorName || studentId);

  return (
    <div className="h-full max-w-4xl mx-auto flex flex-col items-center justify-center text-center gap-8 py-4">
      <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 border border-indigo-400/40 flex items-center justify-center text-indigo-300 shadow-lg shadow-indigo-950/50">
        <HeartHandshake className="w-8 h-8" />
      </div>

      <div className="space-y-3">
        <h2 className="text-5xl font-bold tracking-tight text-white">
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400">
            Thank You &amp; Q&amp;A
          </span>
        </h2>
        <p className="text-lg text-slate-300">{thanksSubtitle}</p>
      </div>

      {/* 汇报人信息卡片（姓名/学号从本地 slides.config.local.json 读取，不入 Git） */}
      <div className="w-full max-w-lg p-6 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-3 shadow-xl">
        {hasIdentity ? (
          <div className="flex items-center justify-center gap-6 flex-wrap text-base">
            {authorName && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase text-slate-500">Name</span>
                <span className="font-semibold text-white">{authorName}</span>
              </div>
            )}
            {authorName && studentId && <span className="text-slate-700">|</span>}
            {studentId && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase text-slate-500">ID</span>
                <span className="font-mono font-semibold text-indigo-300">{studentId}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="text-xs font-mono text-slate-500">
            提示：在本地 <code className="text-slate-300">slides.config.local.json</code> 中填入{' '}
            <code className="text-slate-300">authorName</code> 与{' '}
            <code className="text-slate-300">studentId</code> 即可显示姓名与学号（已加入
            .gitignore）
          </div>
        )}
        <div className="text-xs font-mono text-slate-400 pt-2 border-t border-slate-800/80">
          {affiliation}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <a
          href="../mini-claude-code/index.html"
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium inline-flex items-center gap-1.5 transition"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          回到 Mini Claude Code 实验台
        </a>
      </div>
    </div>
  );
};

const SLIDES: SlideItem[] = [
  {
    id: 1,
    tag: '01 · 抛出问题',
    duration: '',
    title: '一个订单 Bug：100 元商品打八折，程序却算成 20 元',
    render: () => <Slide1Problem />,
  },
  {
    id: 2,
    tag: '02 · 循环与 Function Calling',
    duration: '',
    title: 'Model + Agent Harness：提出调用 → 程序执行 → 结果喂回',
    render: () => <Slide2Loop />,
  },
  {
    id: 3,
    tag: '03 · Context 与 Skill',
    duration: '',
    title: '模型如何知道项目规范？如何按需读取操作手册？',
    render: () => <Slide3ContextSkill />,
  },
  {
    id: 4,
    tag: '04 · MCP 外部接口边界',
    duration: '',
    title: 'MCP：Issue 系统如何接入 Agent（只看接口边界）',
    render: () => <Slide4Mcp />,
  },
  {
    id: 5,
    tag: '05 · 完整修复演示',
    duration: '',
    title: '现场实操：复现失败 → 修改代码 → 验证通过 → 更新 Issue',
    render: () => <Slide5Demo />,
  },
  {
    id: 6,
    tag: '06 · 上下文压缩',
    duration: '',
    title: '单独演示 /compact：释放空间，同时绝不能丢任务状态',
    render: () => <Slide6Compact />,
  },
  {
    id: 7,
    tag: '07 · 回到代码与练习',
    duration: '',
    title: '把刚才看到的每一步，对应回 20 行 Agent Harness 核心循环',
    render: () => <Slide7Code />,
  },
  {
    id: 8,
    tag: '08 · 致谢',
    duration: '',
    title: '谢谢大家 · 请批评指正',
    render: () => <Slide8Thanks />,
  },
];

export const SlidesApp: React.FC = () => {
  const [index, setIndex] = useState(0);
  const scale = useStageScale();
  const current = SLIDES[index];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === 'ArrowRight' || (e.key === ' ' && targetTag !== 'BUTTON')) {
        if (e.key === ' ') e.preventDefault();
        setIndex((i) => Math.min(SLIDES.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setIndex((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 'f') {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen?.();
        } else {
          document.exitFullscreen?.();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const progress = ((index + 1) / SLIDES.length) * 100;
  if (!current) return null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      <div
        className="absolute left-1/2 top-1/2 flex flex-col overflow-hidden bg-slate-950 text-slate-100 select-none"
        style={{
          width: STAGE_WIDTH,
          height: STAGE_HEIGHT,
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
      >
        {/* 轻量环境光，减少深色背景空旷感 */}
        <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full bg-indigo-600/10 blur-3xl" />

        {/* 顶部进度条 */}
        <div className="h-1 bg-slate-900 w-full relative z-10">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* 页眉 */}
        <header className="px-8 py-3.5 flex items-center justify-between border-b border-slate-900 relative z-10">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 font-mono text-xs text-indigo-300 shrink-0">
              {current.tag}
            </span>
            <h1 className="text-lg font-semibold text-slate-100 truncate">{current.title}</h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400 font-mono shrink-0">
            <button
              type="button"
              onClick={() => document.documentElement.requestFullscreen?.()}
              className="hover:text-white flex items-center gap-1"
              title="全屏 (快捷键 F)"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              全屏
            </button>
          </div>
        </header>

        {/* 幻灯片主体（带切换淡入上浮动画） */}
        <main className="flex-1 px-10 py-5 min-h-0 overflow-hidden relative z-10">
          <div key={current.id} className="h-full animate-slide-in">
            {current.render()}
          </div>
        </main>

        {/* 页脚导航 */}
        <footer className="px-8 py-3 border-t border-slate-900 flex items-center justify-between text-xs text-slate-400 relative z-10">
          <div className="font-mono flex items-center gap-3">
            <span>{PRESENTER_CONFIG.copyright}</span>
            <span className="text-slate-700">|</span>
            <span className="text-slate-500">← / → 翻页 · F 全屏</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono px-2">
              {index + 1} / {SLIDES.length}
            </span>
            <button
              type="button"
              onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))}
              disabled={index === SLIDES.length - 1}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 disabled:opacity-30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
