import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  History,
  Minimize2,
  Play,
  Send,
  ShieldAlert,
  Sparkles,
  Terminal,
  Undo2,
  X,
} from 'lucide-react';
import { useAgentStore } from '../../store/useAgentStore';
import type { Message } from '../../core/types';

const SAMPLE_PROMPT = '线上报了 Issue #402，商品打 8 折金额算错了，请按项目规范排查并修复。';

function toolResultBadge(m: Message): { text: string; cls: string } {
  if (m.toolName === 'run_test') {
    if (m.content.includes('2 passed')) {
      return {
        text: '✓ 2 passed',
        cls: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
      };
    }
    if (m.content.includes('FAILED') || m.content.includes('1 failed')) {
      return { text: '✗ 1 failed', cls: 'text-rose-300 bg-rose-500/15 border-rose-500/30' };
    }
  }
  if (m.content.startsWith('OK:')) {
    return { text: '✓ OK', cls: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' };
  }
  if (m.content.startsWith('Error:') || m.content.startsWith('用户拒绝')) {
    return { text: '✗ Error', cls: 'text-rose-300 bg-rose-500/15 border-rose-500/30' };
  }
  return { text: `${m.content.length} chars`, cls: 'text-slate-400 bg-slate-800 border-slate-700' };
}

function getCopyText(m: Message): string {
  if (m.toolCalls && m.toolCalls.length > 0) {
    const callsJson = JSON.stringify(m.toolCalls, null, 2);
    return m.content ? `${m.content}\n\n${callsJson}` : callsJson;
  }
  return m.content;
}

export const ChatPanel: React.FC = () => {
  const [input, setInput] = useState('');
  const [expandedMessages, setExpandedMessages] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmUndoMsg, setConfirmUndoMsg] = useState<Message | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);
  const [draftBeforeHistory, setDraftBeforeHistory] = useState('');

  const listRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const {
    messages,
    isRunning,
    pendingApproval,
    pendingStep,
    promptHistory,
    sendPrompt,
    undoUserMessage,
    resolveApproval,
    advanceStep,
    triggerManualCompact,
  } = useAgentStore();

  useEffect(() => {
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, pendingApproval, pendingStep]);

  const toggleMessage = (id: string) => {
    setExpandedMessages((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = async (e: React.MouseEvent, m: Message) => {
    e.stopPropagation();
    const text = getCopyText(m);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(m.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === m.id ? null : prev));
    }, 1500);
  };

  const handleConfirmUndo = () => {
    if (!confirmUndoMsg) return;
    const restored = undoUserMessage(confirmUndoMsg.id);
    setConfirmUndoMsg(null);
    if (restored !== null) {
      setInput(restored);
      setHistoryCursor(-1);
      window.setTimeout(() => textareaRef.current?.focus(), 0);
    }
  };

  const submitCurrentInput = async () => {
    const text = input.trim();
    if (!text || isRunning) return;
    setInput('');
    setHistoryCursor(-1);
    setHistoryOpen(false);
    if (text === '/compact') {
      await triggerManualCompact();
      return;
    }
    await sendPrompt(text);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCurrentInput();
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter 发送，Shift+Enter 换行（忽略输入法组合态）
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submitCurrentInput();
      return;
    }

    // 上/下方向键在首行或末行快速切换历史输入
    if (e.key === 'ArrowUp' && promptHistory.length > 0) {
      const el = e.currentTarget;
      const beforeCaret = el.value.slice(0, el.selectionStart ?? 0);
      if (!beforeCaret.includes('\n')) {
        e.preventDefault();
        if (historyCursor === -1) {
          setDraftBeforeHistory(input);
          const nextIdx = promptHistory.length - 1;
          setHistoryCursor(nextIdx);
          setInput(promptHistory[nextIdx] ?? '');
        } else if (historyCursor > 0) {
          const nextIdx = historyCursor - 1;
          setHistoryCursor(nextIdx);
          setInput(promptHistory[nextIdx] ?? '');
        }
      }
    } else if (e.key === 'ArrowDown' && historyCursor !== -1) {
      const el = e.currentTarget;
      const afterCaret = el.value.slice(el.selectionEnd ?? el.value.length);
      if (!afterCaret.includes('\n')) {
        e.preventDefault();
        if (historyCursor < promptHistory.length - 1) {
          const nextIdx = historyCursor + 1;
          setHistoryCursor(nextIdx);
          setInput(promptHistory[nextIdx] ?? '');
        } else {
          setHistoryCursor(-1);
          setInput(draftBeforeHistory);
        }
      }
    }
  };

  const selectHistoryItem = (item: string) => {
    setInput(item);
    setHistoryOpen(false);
    setHistoryCursor(-1);
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  };

  return (
    <section className="flex flex-col h-full bg-slate-950 border-r border-slate-800 min-w-0 relative">
      <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
          <Terminal className="w-3.5 h-3.5 text-indigo-400" />
          交互终端 (Claude Code 视图)
        </div>
        <button
          type="button"
          onClick={triggerManualCompact}
          disabled={messages.length <= 2 || isRunning}
          className="flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] hover:bg-amber-500/25 disabled:opacity-40 disabled:cursor-not-allowed transition"
          title="手动触发 /compact 上下文压缩"
        >
          <Minimize2 className="w-3 h-3" />
          /compact 压缩
        </button>
      </div>

      {/* 快捷演示按钮 */}
      {messages.length === 0 && (
        <div className="p-4 m-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-300">
            <Sparkles className="w-4 h-4" />
            一键体验完整 Agent 闭环
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            当前使用<span className="text-slate-200">模拟模型与虚拟工作区</span>展示完整闭环：
            <span className="text-emerald-300">Skill 按需加载</span> →{' '}
            <span className="text-amber-300">MCP 查单</span> →{' '}
            <span className="text-sky-300">复现失败 → 审批改代码 → 回归通过</span> → 完成后可手动点{' '}
            <span className="text-rose-300">/compact 压缩</span> 对比。
          </p>
          <button
            type="button"
            onClick={() => sendPrompt(SAMPLE_PROMPT)}
            disabled={isRunning}
            className="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition"
          >
            <Play className="w-3.5 h-3.5" />
            运行演示：修复 Issue #402 折扣 Bug
          </button>
        </div>
      )}

      {/* 消息列表 */}
      <div ref={listRef} className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {messages.map((m) => {
          const isTool = m.role === 'tool';
          const isToolCallTurn = m.role === 'assistant' && Boolean(m.toolCalls?.length);
          const isUserPrompt = m.role === 'user' && !m.isSummary;
          const isCollapsible = isTool || isToolCallTurn;
          const isOpen = isCollapsible ? Boolean(expandedMessages[m.id]) : true;
          const isCopied = copiedId === m.id;

          if (isTool) {
            const badge = toolResultBadge(m);
            return (
              <div
                key={m.id}
                className="rounded-xl border border-slate-800 bg-slate-900/90 text-slate-300 font-mono text-[11px] overflow-hidden"
              >
                <div className="px-3 py-2 flex items-center gap-2 hover:bg-slate-800/60 transition">
                  <button
                    type="button"
                    onClick={() => toggleMessage(m.id)}
                    className="flex items-center gap-2 text-left flex-1 min-w-0"
                  >
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    )}
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 truncate flex-1">
                      TOOL RESULT · {m.toolName}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] shrink-0 ${badge.cls}`}
                    >
                      {badge.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleCopy(e, m)}
                    className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-700/70 transition shrink-0"
                    title="复制内容"
                  >
                    {isCopied ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
                {isOpen && (
                  <div className="px-3 pb-2.5 pt-1 border-t border-slate-800/80 bg-slate-950/60 whitespace-pre-wrap break-words leading-relaxed">
                    {m.content}
                  </div>
                )}
              </div>
            );
          }

          if (isToolCallTurn) {
            return (
              <div
                key={m.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 text-slate-200 mr-2 text-xs overflow-hidden"
              >
                <div className="px-3 py-2 flex items-center gap-2 hover:bg-slate-800/60 transition">
                  <button
                    type="button"
                    onClick={() => toggleMessage(m.id)}
                    className="flex items-center gap-2 text-left flex-1 min-w-0"
                  >
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    )}
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-indigo-300 shrink-0">
                      ASSISTANT · ACT
                    </span>
                    <div className="flex flex-wrap gap-1 flex-1 min-w-0">
                      {m.toolCalls!.map((tc) => (
                        <span
                          key={tc.id}
                          className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-mono text-[10px] truncate"
                        >
                          {tc.name}()
                        </span>
                      ))}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleCopy(e, m)}
                    className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-700/70 transition shrink-0"
                    title="复制内容"
                  >
                    {isCopied ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
                {isOpen && m.content && (
                  <div className="px-3 pb-2.5 pt-1.5 border-t border-slate-800/80 text-slate-300 whitespace-pre-wrap break-words leading-relaxed">
                    {m.content}
                  </div>
                )}
              </div>
            );
          }

          return (
            <div
              key={m.id}
              className={`rounded-xl p-3 text-xs leading-relaxed border ${
                m.isSummary
                  ? 'bg-amber-500/10 border-amber-500/40 text-amber-100'
                  : isUserPrompt
                    ? 'bg-indigo-600/20 border-indigo-500/30 text-indigo-100 ml-4'
                    : 'bg-slate-900 border-slate-800 text-slate-200 mr-2'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                  {m.isSummary ? 'COMPACT SUMMARY' : m.role}
                </span>
                <div className="flex items-center gap-1">
                  {isUserPrompt && (
                    <button
                      type="button"
                      onClick={() => setConfirmUndoMsg(m)}
                      disabled={isRunning}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] text-indigo-200/80 hover:text-rose-200 hover:bg-rose-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition"
                      title="撤销此轮对话并退回到输入框"
                    >
                      <Undo2 className="w-3 h-3" />
                      Undo
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleCopy(e, m)}
                    className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 transition"
                    title="复制内容"
                  >
                    {isCopied ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </div>
              <div className="whitespace-pre-wrap break-words">{m.content}</div>
            </div>
          );
        })}

        {/* 单步暂停控制条 */}
        {pendingStep && (
          <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/50 space-y-2">
            <div className="text-xs font-medium text-amber-200">
              单步暂停中：{pendingStep.label}
            </div>
            <button
              type="button"
              onClick={advanceStep}
              className="w-full py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Play className="w-3.5 h-3.5" />
              执行下一步
            </button>
          </div>
        )}

        {/* 高危工具人工审批卡片 */}
        {pendingApproval && (
          <div className="p-3 rounded-xl bg-sky-500/15 border border-sky-400/50 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-200">
              <ShieldAlert className="w-4 h-4 text-sky-300" />
              需要人工确认执行工具
            </div>
            <div className="p-2 rounded bg-slate-950 font-mono text-[11px] text-slate-200 overflow-x-auto">
              <div className="text-sky-300 font-semibold">{pendingApproval.call.name}</div>
              <pre className="mt-1 text-slate-400">
                {JSON.stringify(pendingApproval.call.arguments, null, 2)}
              </pre>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => resolveApproval(true)}
                className="py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center justify-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                允许 (Allow)
              </button>
              <button
                type="button"
                onClick={() => resolveApproval(false)}
                className="py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white text-xs font-medium flex items-center justify-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                拒绝 (Deny)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 输入框（支持历史选择、拖拽调大小、Enter 发送、Shift+Enter 换行） */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-slate-800 bg-slate-900/40 relative"
      >
        {/* 历史输入弹出面板 */}
        {historyOpen && (
          <div className="absolute bottom-full left-3 right-3 mb-2 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden z-20">
            <div className="px-3 py-1.5 border-b border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
              <span className="font-semibold">历史输入记录（点击填入）</span>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="hover:text-slate-200"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="max-h-40 overflow-y-auto divide-y divide-slate-800/80">
              {promptHistory.length === 0 ? (
                <div className="px-3 py-2.5 text-[11px] text-slate-500">暂无历史输入</div>
              ) : (
                [...promptHistory].reverse().map((item, idx) => (
                  <button
                    type="button"
                    key={`${idx}_${item.slice(0, 16)}`}
                    onClick={() => selectHistoryItem(item)}
                    className="w-full px-3 py-2 text-left text-xs text-slate-300 hover:bg-slate-800/80 hover:text-white transition truncate block"
                    title={item}
                  >
                    {item}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <textarea
            ref={textareaRef}
            rows={2}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setHistoryCursor(-1);
            }}
            onKeyDown={handleTextareaKeyDown}
            placeholder="输入任务，或输入 /compact 触发压缩...（Enter 发送 · Shift+Enter 换行 · ↑/↓ 历史）"
            disabled={isRunning}
            className="w-full min-h-[54px] max-h-48 resize-y px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 leading-relaxed"
          />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHistoryOpen((v) => !v)}
                disabled={isRunning}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] transition ${
                  historyOpen
                    ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
                title="查看并选择历史输入（也支持 ↑/↓ 方向键）"
              >
                <History className="w-3 h-3" />
                历史 ({promptHistory.length})
              </button>
              <span className="text-[10px] text-slate-500 hidden sm:inline">
                Enter 发送 · Shift+Enter 换行
              </span>
            </div>
            <button
              type="submit"
              disabled={isRunning || !input.trim()}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-medium inline-flex items-center gap-1.5 transition"
            >
              <Send className="w-3.5 h-3.5" />
              发送
            </button>
          </div>
        </div>
      </form>

      {/* Undo 确认弹窗 */}
      {confirmUndoMsg && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Undo2 className="w-4 h-4 text-rose-400" />
              确认撤销此轮对话 (Undo)？
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              撤销后，该条用户输入会退回到输入框，同时清除该轮及之后的对话历史、上下文快照、执行轨迹与工作区修改。
            </p>
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-indigo-200 line-clamp-3">
              {confirmUndoMsg.content}
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmUndoMsg(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmUndo}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-medium text-white transition"
              >
                确认撤销
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
