import React from 'react';
import {
  Cpu,
  KeyRound,
  Minimize2,
  Presentation,
  RotateCcw,
  ShieldCheck,
  StepForward,
} from 'lucide-react';
import { useAgentStore } from '../store/useAgentStore';

interface HeaderBarProps {
  onOpenByok: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({ onOpenByok }) => {
  const {
    mode,
    setMode,
    stepByStep,
    setStepByStep,
    requireApproval,
    setRequireApproval,
    autoCompact,
    setAutoCompact,
    byokConfig,
    resetAll,
  } = useAgentStore();

  return (
    <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/90 px-4 py-2 lg:flex-nowrap lg:py-0">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
          <Cpu className="w-4 h-4" />
        </div>
        <div>
          <h1 className="text-sm font-semibold text-slate-100 leading-tight">Mini Claude Code</h1>
          <p className="text-[11px] text-slate-400">
            AI Agent 原理白盒可视化实验室 · CLAUDE.md → @AGENTS.md
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {/* 模式切换：Mock vs BYOK */}
        <div className="flex rounded-lg bg-slate-950 p-0.5 border border-slate-800 text-xs">
          <button
            onClick={() => setMode('mock')}
            className={`px-2.5 py-1 rounded-md transition ${
              mode === 'mock'
                ? 'bg-indigo-600 text-white font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            MOCK 模式
          </button>
          <button
            onClick={() => setMode('byok')}
            className={`px-2.5 py-1 rounded-md transition ${
              mode === 'byok'
                ? 'bg-emerald-600 text-white font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            BYOK 模式
          </button>
        </div>

        {/* 单步演示开关 */}
        <button
          onClick={() => setStepByStep(!stepByStep)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition ${
            stepByStep
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
          }`}
          title="开启后每轮推理暂停，便于逐步观察"
        >
          <StepForward className="w-3.5 h-3.5" />
          单步暂停: {stepByStep ? '开' : '关'}
        </button>

        {/* 高危审批开关 */}
        <button
          onClick={() => setRequireApproval(!requireApproval)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition ${
            requireApproval
              ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
          }`}
          title="执行 edit_file / run_test 前弹出人工确认"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          工具审批: {requireApproval ? '开' : '关'}
        </button>

        {/* 自动压缩开关（默认关，方便演示完修复后再手动对比 /compact） */}
        <button
          onClick={() => setAutoCompact(!autoCompact)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition ${
            autoCompact
              ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
          }`}
          title="默认关闭，便于先完整演示修复闭环，再手动点击 /compact 对比压缩前后"
        >
          <Minimize2 className="w-3.5 h-3.5" />
          自动压缩: {autoCompact ? '开' : '关'}
        </button>

        {/* BYOK 设置 */}
        <button
          onClick={onOpenByok}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-xs text-slate-200 transition"
        >
          <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
          BYOK 设置
          {byokConfig.apiKey && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
        </button>

        {/* 原理演示 PPT 入口 */}
        <a
          href="../mini-claude-code-slides/index.html"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-violet-500/40 bg-violet-500/15 hover:bg-violet-500/25 text-xs text-violet-200 transition"
        >
          <Presentation className="w-3.5 h-3.5" />
          原理 PPT
        </a>

        {/* 重置 */}
        <button
          onClick={resetAll}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-rose-500/50 hover:text-rose-300 text-xs text-slate-400 transition"
          title="重置工作区、上下文、Skill 与 MCP 状态"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          重置
        </button>
      </div>
    </header>
  );
};
