import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Code2,
  Database,
  FileText,
  Layers,
  Minimize2,
  Plug,
  X,
} from 'lucide-react';
import { useAgentStore } from '../../store/useAgentStore';
import type {
  ContextSegment,
  JsonRpcRequest,
  JsonRpcResponse,
  McpLogEntry,
} from '../../core/types';

function summarizeMcpLog(log: McpLogEntry): string {
  if (log.direction === 'client->server') {
    const req = log.payload as JsonRpcRequest;
    const params = req.params ?? {};
    if (log.method === 'initialize') {
      const info = params.clientInfo as { name?: string; version?: string } | undefined;
      return info?.name
        ? `client: ${info.name}${info.version ? ` v${info.version}` : ''}`
        : '发起握手';
    }
    if (log.method === 'tools/list') {
      return '请求外部工具清单';
    }
    if (log.method === 'tools/call') {
      const name = String(params.name ?? '');
      const args = (params.arguments ?? {}) as Record<string, unknown>;
      const argPreview = Object.entries(args)
        .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
        .join(', ');
      return `${name}(${argPreview})`;
    }
    return Object.keys(params).length ? JSON.stringify(params) : '无参数';
  }

  const resp = log.payload as JsonRpcResponse;
  if (resp.error) {
    return `Error (${resp.error.code}): ${resp.error.message}`;
  }
  const result = (resp.result ?? {}) as Record<string, unknown>;
  if (log.method === 'initialize') {
    const serverInfo = result.serverInfo as { name?: string; version?: string } | undefined;
    const proto = result.protocolVersion ? ` · v${String(result.protocolVersion)}` : '';
    return `server: ${serverInfo?.name ?? 'unknown'}${proto}`;
  }
  if (log.method === 'tools/list') {
    const tools = (result.tools as Array<{ name: string }> | undefined) ?? [];
    const names = tools.map((t) => t.name).join(', ');
    return `返回 ${tools.length} 个工具：${names}`;
  }
  if (log.method === 'tools/call') {
    const content = result.content as Array<{ text?: string }> | undefined;
    const text = content?.[0]?.text ?? '';
    if (text.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(text) as { id?: string; status?: string; title?: string };
        if (parsed.id && parsed.title) {
          return `Issue #${parsed.id} [${parsed.status ?? ''}] ${parsed.title}`;
        }
      } catch {
        // fallback to plain text preview
      }
    }
    return text.replace(/\s+/g, ' ').slice(0, 72) || '执行完成';
  }
  return 'OK';
}

export const InspectorPanel: React.FC = () => {
  const { contextSnapshot, skillsMeta, mcpLogs, lastCompactDiff, getSkillRawBody } =
    useAgentStore();

  const [tab, setTab] = useState<'context' | 'skills' | 'mcp' | 'compact'>('context');
  const [showRawJson, setShowRawJson] = useState(false);
  const [previewSkill, setPreviewSkill] = useState<string | null>(null);
  const [selectedSegmentId, setSelectedSegmentId] = useState<ContextSegment['id'] | null>(null);
  const [hoveredSegmentId, setHoveredSegmentId] = useState<ContextSegment['id'] | null>(null);
  const [expandedSegments, setExpandedSegments] = useState<Record<string, boolean>>({});
  const [expandedHistoryMsgs, setExpandedHistoryMsgs] = useState<Record<string, boolean>>({});
  const [expandedMcpLogs, setExpandedMcpLogs] = useState<Record<string, boolean>>({});

  const pct = Math.round(contextSnapshot.usageRatio * 100);

  const handleSelectSegment = (id: ContextSegment['id']) => {
    setSelectedSegmentId((prev) => {
      const next = prev === id ? null : id;
      if (next) {
        setTab('context');
        setShowRawJson(false);
        setExpandedSegments((exp) => ({ ...exp, [next]: true }));
      }
      return next;
    });
  };

  const toggleSegment = (id: string) => {
    setExpandedSegments((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleHistoryMsg = (id: string) => {
    setExpandedHistoryMsgs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleMcpLog = (id: string) => {
    setExpandedMcpLogs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const visibleSegments = selectedSegmentId
    ? contextSnapshot.segments.filter((s) => s.id === selectedSegmentId)
    : contextSnapshot.segments;

  return (
    <section className="flex flex-col h-full bg-slate-950 min-w-0">
      {/* 顶部常驻：上下文 Token 水位条 */}
      <div className="p-3.5 border-b border-slate-800 bg-slate-900/50 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <Layers className="w-3.5 h-3.5 text-violet-400" />
            上下文窗口水位 (Context)
          </div>
          <span
            className={`text-xs font-mono font-semibold ${
              pct >= 80 ? 'text-rose-400' : pct >= 55 ? 'text-amber-300' : 'text-emerald-300'
            }`}
          >
            {contextSnapshot.totalTokens} / {contextSnapshot.maxTokens} ({pct}%)
          </span>
        </div>

        {/* 分段堆叠进度条（支持 hover 高亮与点击筛选） */}
        <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden flex">
          {contextSnapshot.segments.map((seg) => {
            const widthPct = Math.min(100, (seg.tokens / contextSnapshot.maxTokens) * 100);
            const isSelected = selectedSegmentId === seg.id;
            const isHovered = hoveredSegmentId === seg.id;
            const isDimmed =
              (selectedSegmentId !== null && !isSelected) ||
              (hoveredSegmentId !== null && !isHovered && !isSelected);
            return (
              <button
                type="button"
                key={seg.id}
                onClick={() => handleSelectSegment(seg.id)}
                onMouseEnter={() => setHoveredSegmentId(seg.id)}
                onMouseLeave={() => setHoveredSegmentId(null)}
                style={{ width: `${widthPct}%`, backgroundColor: seg.color }}
                title={`${seg.label}: ${seg.tokens} tokens（点击仅查看此项）`}
                className={`h-full cursor-pointer transition-all duration-200 focus:outline-none ${
                  isDimmed ? 'opacity-35' : 'opacity-100'
                } ${isHovered || isSelected ? 'brightness-125' : ''}`}
              />
            );
          })}
        </div>

        {/* 图例（支持 hover 联动与点击筛选） */}
        <div className="flex flex-wrap gap-1.5">
          {contextSnapshot.segments.map((seg) => {
            const isSelected = selectedSegmentId === seg.id;
            const isHovered = hoveredSegmentId === seg.id;
            return (
              <button
                type="button"
                key={seg.id}
                onClick={() => handleSelectSegment(seg.id)}
                onMouseEnter={() => setHoveredSegmentId(seg.id)}
                onMouseLeave={() => setHoveredSegmentId(null)}
                className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded-md border text-[10px] transition cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-500/20 border-indigo-400/60 text-white'
                    : isHovered
                      ? 'bg-slate-800 border-slate-600 text-slate-100'
                      : 'bg-transparent border-transparent text-slate-300 hover:bg-slate-800/70'
                }`}
                title="点击筛选上下文内容"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span>{seg.label}</span>
                <span className="font-mono text-slate-500">{seg.tokens}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 内部透视 Tab 栏 */}
      <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-900/30 text-[11px]">
        {[
          { id: 'context', label: '上下文', icon: Database },
          { id: 'skills', label: 'Skills', icon: BookOpen },
          { id: 'mcp', label: `MCP (${mcpLogs.length})`, icon: Plug },
          { id: 'compact', label: '压缩对比', icon: Minimize2 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`py-2 flex items-center justify-center gap-1 border-b-2 transition ${
                tab === t.id
                  ? 'border-indigo-400 text-indigo-300 font-medium bg-indigo-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3 h-3" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 内容区 */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
        {tab === 'context' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] text-slate-400 truncate">
                  {selectedSegmentId ? '已按上方水位筛选显示' : '实时展示发给 LLM 的完整上下文构成'}
                </span>
                {selectedSegmentId && (
                  <button
                    type="button"
                    onClick={() => setSelectedSegmentId(null)}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/25 text-[10px] shrink-0 transition"
                  >
                    显示全部
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowRawJson(!showRawJson)}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white text-[10px] font-mono shrink-0"
              >
                <Code2 className="w-3 h-3" />
                {showRawJson ? '分层视图' : '原始 JSON'}
              </button>
            </div>

            {showRawJson ? (
              <pre className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[10px] text-slate-300 whitespace-pre-wrap break-all">
                {JSON.stringify(contextSnapshot.rawPayload, null, 2)}
              </pre>
            ) : (
              visibleSegments.map((seg) => {
                const isOpen = Boolean(expandedSegments[seg.id]);
                return (
                  <div
                    key={seg.id}
                    className="rounded-lg bg-slate-900/70 border border-slate-800 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSegment(seg.id)}
                      className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-800/60 transition"
                    >
                      <div className="flex items-center gap-1.5 font-medium text-slate-200 min-w-0">
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="truncate">{seg.label}</span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                        {seg.tokens} tok
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-2.5 pb-2.5 pt-1.5 border-t border-slate-800/80 space-y-1.5 bg-slate-950/50">
                        {seg.meta && (
                          <div className="text-[10px] text-violet-300 bg-violet-500/10 border border-violet-500/30 px-2 py-0.5 rounded">
                            {seg.meta}
                          </div>
                        )}
                        {seg.id === 'history' ? (
                          contextSnapshot.rawPayload.messages.length === 0 ? (
                            <div className="text-[10px] font-mono text-slate-500 py-1">
                              (暂无对话历史)
                            </div>
                          ) : (
                            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                              {contextSnapshot.rawPayload.messages.map((m, idx) => {
                                const msgOpen = Boolean(expandedHistoryMsgs[m.id]);
                                const roleLabel = m.isSummary
                                  ? 'COMPACT SUMMARY'
                                  : m.role === 'tool'
                                    ? `TOOL · ${m.toolName ?? 'unknown'}`
                                    : m.role.toUpperCase();
                                const roleCls = m.isSummary
                                  ? 'text-amber-300 bg-amber-500/15 border-amber-500/30'
                                  : m.role === 'user'
                                    ? 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30'
                                    : m.role === 'tool'
                                      ? 'text-sky-300 bg-sky-500/15 border-sky-500/30'
                                      : 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30';
                                const preview = m.toolCalls?.length
                                  ? `calls: ${m.toolCalls.map((tc) => tc.name).join(', ')}`
                                  : m.content.replace(/\s+/g, ' ').slice(0, 64);

                                return (
                                  <div
                                    key={m.id}
                                    className="rounded-md bg-slate-900/90 border border-slate-800 overflow-hidden"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => toggleHistoryMsg(m.id)}
                                      className="w-full px-2 py-1.5 flex items-center gap-1.5 text-left hover:bg-slate-800/60 transition"
                                    >
                                      {msgOpen ? (
                                        <ChevronDown className="w-3 h-3 text-slate-500 shrink-0" />
                                      ) : (
                                        <ChevronRight className="w-3 h-3 text-slate-500 shrink-0" />
                                      )}
                                      <span className="text-[10px] font-mono text-slate-500 shrink-0">
                                        #{idx + 1}
                                      </span>
                                      <span
                                        className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-semibold shrink-0 ${roleCls}`}
                                      >
                                        {roleLabel}
                                      </span>
                                      <span className="text-[10px] font-mono text-slate-400 truncate flex-1">
                                        {preview}
                                      </span>
                                    </button>
                                    {msgOpen && (
                                      <div className="px-2.5 pb-2 pt-1.5 border-t border-slate-800/80 bg-slate-950/70 space-y-1.5">
                                        {m.content && (
                                          <pre className="text-[10px] font-mono text-slate-300 whitespace-pre-wrap break-words leading-relaxed max-h-40 overflow-y-auto">
                                            {m.content}
                                          </pre>
                                        )}
                                        {m.toolCalls && m.toolCalls.length > 0 && (
                                          <pre className="text-[10px] font-mono text-sky-300/90 whitespace-pre-wrap break-words bg-slate-900/80 p-1.5 rounded border border-slate-800">
                                            {JSON.stringify(m.toolCalls, null, 2)}
                                          </pre>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )
                        ) : (
                          <pre className="text-[10px] font-mono text-slate-400 whitespace-pre-wrap break-words max-h-48 overflow-y-auto">
                            {seg.content}
                          </pre>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </>
        )}

        {tab === 'skills' && (
          <div className="space-y-2.5">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              两阶段渐进式加载：启动时仅把名称与简介注入上下文（省 Token），模型调用{' '}
              <code className="font-mono text-emerald-300">load_skill</code> 后才会注入完整正文。
            </p>
            {skillsMeta.map((s) => (
              <div
                key={s.name}
                className={`rounded-xl p-3 border space-y-2 transition ${
                  s.status === 'active'
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : 'bg-slate-900/70 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-slate-100">{s.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      s.status === 'active'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {s.status === 'active' ? '● 已注入上下文' : '○ 休眠（仅摘要）'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">{s.description}</p>
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>完整正文约 {s.bodyTokens} Tokens</span>
                  <button
                    type="button"
                    onClick={() => setPreviewSkill(previewSkill === s.name ? null : s.name)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border font-medium transition ${
                      previewSkill === s.name
                        ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                        : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:border-indigo-400/50 hover:text-indigo-200'
                    }`}
                  >
                    <FileText className="w-3 h-3" />
                    {previewSkill === s.name ? '收起正文' : '查看 SKILL.md'}
                  </button>
                </div>
                {previewSkill === s.name && (
                  <pre className="p-2 rounded bg-slate-950 border border-slate-800 font-mono text-[10px] text-slate-300 whitespace-pre-wrap">
                    {getSkillRawBody(s.name)}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'mcp' && (
          <div className="space-y-2">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              内存版 MCP Client ↔ Server 实时 JSON-RPC 2.0 通信日志（含启动时{' '}
              <code className="font-mono text-amber-300">initialize</code> 与{' '}
              <code className="font-mono text-amber-300">tools/list</code> 自动发现）。
            </p>
            {mcpLogs.map((log) => {
              const isOpen = Boolean(expandedMcpLogs[log.id]);
              const summary = summarizeMcpLog(log);
              const rpcId = log.payload.id;
              return (
                <div
                  key={log.id}
                  className="rounded-lg bg-slate-900/80 border border-slate-800 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleMcpLog(log.id)}
                    className="w-full px-2.5 py-2 text-left hover:bg-slate-800/60 transition space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        <span className="text-slate-500 shrink-0">#{rpcId}</span>
                        <span
                          className={`inline-flex items-center gap-1 ${
                            log.direction === 'client->server' ? 'text-sky-300' : 'text-amber-300'
                          }`}
                        >
                          <span>Client</span>
                          <span className="font-bold">
                            {log.direction === 'client->server' ? '→' : '←'}
                          </span>
                          <span>Server</span>
                        </span>
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-300 shrink-0">
                        {log.method}
                      </span>
                    </div>
                    <div className="pl-5 text-[11px] font-mono text-slate-300 truncate">
                      {summary}
                    </div>
                  </button>
                  {isOpen && (
                    <div className="px-2.5 pb-2.5 pt-1 border-t border-slate-800/80 bg-slate-950/60">
                      <pre className="text-[10px] font-mono text-slate-300 whitespace-pre-wrap break-all">
                        {JSON.stringify(log.payload, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'compact' && (
          <div className="space-y-3">
            {!lastCompactDiff ? (
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 text-slate-400 text-center space-y-1.5">
                <p>尚未触发过上下文压缩</p>
                <p className="text-[11px] text-slate-500">
                  运行几轮对话后，点击左上角 <code className="text-amber-300">/compact</code>{' '}
                  或等水位超过 82% 自动触发。
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400">压缩前</div>
                    <div className="text-sm font-mono font-bold text-rose-300">
                      {lastCompactDiff.beforeTokens}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[10px] text-slate-400">压缩后</div>
                    <div className="text-sm font-mono font-bold text-emerald-300">
                      {lastCompactDiff.afterTokens}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                    <div className="text-[10px] text-emerald-300">净节省</div>
                    <div className="text-sm font-mono font-bold text-emerald-200">
                      -{lastCompactDiff.savedTokens}
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 space-y-1">
                  <div className="text-[11px] font-semibold text-amber-200">
                    生成的高密度交接摘要（替代了 {lastCompactDiff.removedMessageCount} 条旧消息）
                  </div>
                  <pre className="text-[11px] font-mono text-amber-100/90 whitespace-pre-wrap leading-relaxed">
                    {lastCompactDiff.summaryText}
                  </pre>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
