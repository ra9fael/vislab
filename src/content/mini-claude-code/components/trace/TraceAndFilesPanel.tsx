import React, { useEffect, useRef, useState } from 'react';
import { Activity, ChevronDown, ChevronRight, FileCode2, FolderOpen } from 'lucide-react';
import { useAgentStore } from '../../store/useAgentStore';
import type { AgentEvent } from '../../core/types';

function badgeForEvent(evt: AgentEvent): { text: string; cls: string } {
  if (evt.type === 'llm_thought')
    return { text: 'THINK', cls: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' };
  if (evt.type === 'tool_call') {
    if (evt.source === 'mcp')
      return { text: 'MCP CALL', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
    if (evt.source === 'skill')
      return {
        text: 'SKILL CALL',
        cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      };
    return { text: 'BUILTIN TOOL', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/40' };
  }
  if (evt.type === 'tool_result')
    return { text: 'OBSERVE', cls: 'bg-slate-700/60 text-slate-200 border-slate-600' };
  if (evt.type === 'skill_loaded')
    return {
      text: 'SKILL INJECT',
      cls: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    };
  if (evt.type === 'context_compacted')
    return { text: 'COMPACT', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40' };
  if (evt.type === 'final_answer')
    return { text: 'FINAL', cls: 'bg-violet-500/20 text-violet-200 border-violet-400/40' };
  return { text: evt.type.toUpperCase(), cls: 'bg-slate-800 text-slate-400 border-slate-700' };
}

export const TraceAndFilesPanel: React.FC = () => {
  const { events, files } = useAgentStore();
  const [selectedFile, setSelectedFile] = useState<string>('order.py');
  const [expandedEvents, setExpandedEvents] = useState<Record<string, boolean>>({});
  const [traceCollapsed, setTraceCollapsed] = useState(false);
  const [filesCollapsed, setFilesCollapsed] = useState(false);
  const traceListRef = useRef<HTMLDivElement | null>(null);

  const activeFile = files.find((f) => f.path === selectedFile) ?? files[0];

  // 新事件到来时自动滚到底部，确保内置工具调用（read_file / edit_file / run_test）始终可见
  useEffect(() => {
    const el = traceListRef.current;
    if (el && !traceCollapsed) {
      el.scrollTop = el.scrollHeight;
    }
  }, [events.length, traceCollapsed]);

  // 当某个文件被 edit_file 修改时自动切到该文件以高亮 Diff。
  // 用「渲染期派生状态」而不是 effect，避免 effect → setState 的级联渲染。
  const modifiedFile = files.find((f) => f.modified);
  const [lastModifiedPath, setLastModifiedPath] = useState<string | undefined>(modifiedFile?.path);
  if (modifiedFile && modifiedFile.path !== lastModifiedPath) {
    setLastModifiedPath(modifiedFile.path);
    setSelectedFile(modifiedFile.path);
  }

  const toggleEvent = (id: string) => {
    setExpandedEvents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section className="flex flex-col h-full bg-slate-950 border-r border-slate-800 min-w-0">
      {/* 上半区：ReAct 执行轨迹时间轴（支持折叠） */}
      <div
        className={`flex flex-col min-h-0 border-b border-slate-800 ${
          traceCollapsed ? 'shrink-0' : 'flex-1'
        }`}
      >
        <div className="px-3.5 py-2.5 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setTraceCollapsed((v) => !v)}
            className="flex items-center gap-2 text-xs font-semibold text-slate-200 hover:text-white transition"
          >
            {traceCollapsed ? (
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
            <Activity className="w-3.5 h-3.5 text-sky-400" />
            内部执行轨迹 (Think → Act → Observe)
          </button>
          <span className="text-[11px] text-slate-500">{events.length} 条事件</span>
        </div>

        {!traceCollapsed && (
          <div ref={traceListRef} className="flex-1 overflow-y-auto p-3 space-y-2">
            {events.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                发起任务后，这里会实时展开 Agent 每一步的思考、工具调用和观测结果
              </div>
            ) : (
              events.map((evt) => {
                const badge = badgeForEvent(evt);
                const isOpen = expandedEvents[evt.id] ?? evt.type === 'tool_call';
                return (
                  <div
                    key={evt.id}
                    className="rounded-lg bg-slate-900/80 border border-slate-800 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleEvent(evt.id)}
                      className="w-full px-3 py-2 flex items-center gap-2 text-left hover:bg-slate-800/60 transition"
                    >
                      {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      )}
                      <span className="text-[10px] font-mono text-slate-500">#{evt.step}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-semibold shrink-0 ${badge.cls}`}
                      >
                        {badge.text}
                      </span>
                      <span className="text-xs text-slate-200 truncate flex-1">{evt.title}</span>
                    </button>
                    {isOpen && evt.detail && (
                      <div className="px-3 pb-2.5 pt-1 border-t border-slate-800/80 bg-slate-950/60">
                        <pre className="text-[11px] font-mono text-slate-300 whitespace-pre-wrap break-words leading-relaxed">
                          {evt.detail}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* 下半区：虚拟文件系统（实时显示修改 Diff，支持折叠） */}
      <div
        className={`flex flex-col min-h-0 ${
          filesCollapsed ? 'shrink-0' : traceCollapsed ? 'flex-1' : 'h-[42%]'
        }`}
      >
        <div className="px-3.5 py-2 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setFilesCollapsed((v) => !v)}
            className="flex items-center gap-2 text-xs font-semibold text-slate-200 hover:text-white transition shrink-0"
          >
            {filesCollapsed ? (
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
            <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
            工作区
          </button>
          {!filesCollapsed && (
            <div className="flex items-center gap-1 overflow-x-auto">
              {files.map((f) => (
                <button
                  type="button"
                  key={f.path}
                  onClick={() => setSelectedFile(f.path)}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono flex items-center gap-1 transition ${
                    activeFile?.path === f.path
                      ? 'bg-slate-800 text-indigo-300 border border-indigo-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <FileCode2 className="w-3 h-3" />
                  {f.path}
                  {f.modified && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {!filesCollapsed && (
          <div className="flex-1 overflow-y-auto p-3 bg-slate-950 font-mono text-[11px] leading-relaxed">
            {activeFile && (
              <div>
                {activeFile.content.split('\n').map((line, idx) => {
                  const prevLines = activeFile.previousContent?.split('\n');
                  const changed = prevLines && prevLines[idx] !== line;
                  return (
                    <div
                      key={idx}
                      className={`flex gap-3 px-1.5 rounded ${
                        changed ? 'bg-emerald-500/15 text-emerald-200' : 'text-slate-300'
                      }`}
                    >
                      <span className="w-5 text-right text-slate-600 select-none">{idx + 1}</span>
                      <span className="whitespace-pre-wrap break-all">{line || ' '}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
