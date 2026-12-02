import { estimateTokens } from './skill-registry';
import type { CompactDiff, ContextSnapshot, Message, ToolDefinition } from './types';

export interface FileReader {
  readFile(path: string): string | undefined;
}

const BASE_SYSTEM_PROMPT = `你是 Mini Claude Code，一个透明、严谨的 AI 编程助手。
工作原则：
1. 仔细阅读上下文中的项目规范（CLAUDE.md / AGENTS.md）。
2. 当任务需要外部数据或操作代码时，优先通过 Function Calling 调用合适工具。
3. 每次行动前简要说明你的思考与计划，收到工具结果后再决定下一步。`;

export class ContextManager {
  private messages: Message[] = [];
  private maxTokens: number;
  private lastCompactDiff: CompactDiff | null = null;

  constructor(maxTokens = 3200) {
    this.maxTokens = maxTokens;
  }

  setMaxTokens(maxTokens: number): void {
    this.maxTokens = maxTokens;
  }

  getMessages(): Message[] {
    return [...this.messages];
  }

  getLastCompactDiff(): CompactDiff | null {
    return this.lastCompactDiff;
  }

  addMessage(msg: Omit<Message, 'id' | 'timestamp'>): Message {
    const full: Message = {
      ...msg,
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
    };
    this.messages.push(full);
    return full;
  }

  /** 解析 CLAUDE.md 中的 @filename 引用（例如 @AGENTS.md） */
  resolveMemoryFiles(fs: FileReader): {
    content: string;
    references: Array<{ from: string; to: string }>;
  } {
    const claudeMd = fs.readFile('CLAUDE.md');
    if (!claudeMd) {
      return { content: '(未检测到 CLAUDE.md)', references: [] };
    }

    const references: Array<{ from: string; to: string }> = [];
    const lines = claudeMd.split('\n');
    const resolvedParts: string[] = ['## 项目记忆 (CLAUDE.md)'];

    for (const line of lines) {
      const trimmed = line.trim();
      const refMatch = trimmed.match(/^@([\w./-]+)$/);
      if (refMatch) {
        const target = refMatch[1];
        if (!target) continue;
        const targetContent = fs.readFile(target);
        if (targetContent) {
          references.push({ from: 'CLAUDE.md', to: target });
          resolvedParts.push(`<!-- 由 CLAUDE.md 中的 @${target} 自动展开 -->\n${targetContent}`);
        } else {
          resolvedParts.push(`<!-- 引用失败: 未找到 ${target} -->`);
        }
      } else if (trimmed.length > 0) {
        resolvedParts.push(line);
      }
    }

    return { content: resolvedParts.join('\n\n'), references };
  }

  buildSnapshot(
    fs: FileReader,
    skillIndexPrompt: string,
    tools: ToolDefinition[],
  ): ContextSnapshot {
    const memory = this.resolveMemoryFiles(fs);
    const cleanTools = tools.map(({ name, description, parameters }) => ({
      name,
      description,
      parameters,
    }));
    const toolsText = JSON.stringify(cleanTools, null, 2);
    const historyText = this.messages
      .map(
        (m) =>
          `[${m.role}${m.toolName ? ':' + m.toolName : ''}] ${m.content}${m.toolCalls ? JSON.stringify(m.toolCalls) : ''}`,
      )
      .join('\n');

    const segments: ContextSnapshot['segments'] = [
      {
        id: 'system',
        label: 'System Prompt',
        color: '#6366f1',
        tokens: estimateTokens(BASE_SYSTEM_PROMPT),
        content: BASE_SYSTEM_PROMPT,
      },
      {
        id: 'memory',
        label: memory.references.length
          ? `CLAUDE.md → @${memory.references[0]?.to ?? ''}`
          : 'CLAUDE.md',
        color: '#8b5cf6',
        tokens: estimateTokens(memory.content),
        content: memory.content,
        meta: memory.references.length
          ? `已自动展开引用: ${memory.references.map((r) => `${r.from} -> ${r.to}`).join(', ')}`
          : undefined,
      },
      {
        id: 'skills',
        label: 'Skills 摘要索引',
        color: '#10b981',
        tokens: estimateTokens(skillIndexPrompt),
        content: skillIndexPrompt,
      },
      {
        id: 'tools',
        label: `Tools Schema (${tools.length})`,
        color: '#f59e0b',
        tokens: estimateTokens(toolsText),
        content: toolsText,
      },
      {
        id: 'history',
        label: `对话与工具历史 (${this.messages.length} 条)`,
        color: '#0ea5e9',
        tokens: estimateTokens(historyText),
        content: historyText || '(暂无对话历史)',
      },
    ];

    const totalTokens = segments.reduce((sum, s) => sum + s.tokens, 0);
    const fullSystemPrompt = [BASE_SYSTEM_PROMPT, memory.content, skillIndexPrompt].join('\n\n');

    return {
      segments,
      totalTokens,
      maxTokens: this.maxTokens,
      usageRatio: Math.min(1, totalTokens / this.maxTokens),
      resolvedReferences: memory.references,
      rawPayload: {
        system: fullSystemPrompt,
        tools: cleanTools,
        messages: this.getMessages(),
      },
    };
  }

  /**
   * 上下文压缩 (/compact)：
   * 保留最近一个完整的交互单元（避免拆散 assistant toolCalls 与对应的 tool 返回），
   * 将更早的冗长对话和工具输出浓缩为一条高密度结构化交接摘要。
   */
  async compact(
    fs: FileReader,
    skillIndexPrompt: string,
    tools: ToolDefinition[],
    customSummarizer?: (older: Message[]) => Promise<string>,
  ): Promise<CompactDiff | null> {
    if (this.messages.length <= 2) return null;

    const splitIndex = this.findCompactSplitIndex();
    if (splitIndex <= 0) return null;

    const beforeSnapshot = this.buildSnapshot(fs, skillIndexPrompt, tools);
    const beforeMessages = this.getMessages();

    const olderMessages = this.messages.slice(0, splitIndex);
    const recentMessages = this.messages.slice(splitIndex);

    let summaryText: string;
    if (customSummarizer) {
      summaryText = await customSummarizer(olderMessages);
    } else {
      summaryText = this.buildDeterministicSummary(olderMessages);
    }

    const summaryMsg: Message = {
      id: `compact_${Date.now()}`,
      role: 'user',
      content: summaryText,
      timestamp: Date.now(),
      isSummary: true,
    };

    this.messages = [summaryMsg, ...recentMessages];
    const afterSnapshot = this.buildSnapshot(fs, skillIndexPrompt, tools);

    const diff: CompactDiff = {
      timestamp: Date.now(),
      beforeTokens: beforeSnapshot.totalTokens,
      afterTokens: afterSnapshot.totalTokens,
      savedTokens: Math.max(0, beforeSnapshot.totalTokens - afterSnapshot.totalTokens),
      removedMessageCount: olderMessages.length,
      summaryText,
      beforeMessages,
      afterMessages: this.getMessages(),
    };

    this.lastCompactDiff = diff;
    return diff;
  }

  /**
   * 计算压缩切分点：保留末尾最近一个完整交互单元。
   * - 若末尾是连续的 tool 消息，向前合并到发起调用的 assistant(toolCalls) 一起保留；
   * - 若末尾是最终 assistant 回复，仅保留该最终回复（或若前一条就是 user，则一起保留）。
   */
  private findCompactSplitIndex(): number {
    const len = this.messages.length;
    if (len <= 2) return 0;

    let splitIndex = len - 1;
    const last = this.messages[len - 1];
    if (!last) return 0;

    if (last.role === 'tool') {
      // 跳过末尾所有连续的 tool 返回
      while (splitIndex > 0 && this.messages[splitIndex - 1]?.role === 'tool') {
        splitIndex--;
      }
      // 向前合并发起这些工具调用的 assistant 消息，避免产生孤立的 tool 消息
      if (splitIndex > 0 && this.messages[splitIndex - 1]?.role === 'assistant') {
        splitIndex--;
      }
    } else if (last.role === 'assistant' && !last.toolCalls?.length) {
      // 最终文本回复：保留最后 1 条回复即可（若其前一条是普通 user 且不是第 0 条，也可保留）
      splitIndex = len - 1;
    } else {
      splitIndex = Math.max(1, len - 2);
    }

    return splitIndex;
  }

  private buildDeterministicSummary(older: Message[]): string {
    // 若早期消息里已有历史摘要，提取其中保留的原始目标
    const priorSummary = older.find((m) => m.isSummary);
    const priorGoalMatch = priorSummary?.content.match(/- 核心目标：(.+)/);
    const firstUserGoal = older.find((m) => m.role === 'user' && !m.isSummary)?.content;
    const userGoal = firstUserGoal ?? priorGoalMatch?.[1]?.trim() ?? '继续当前开发任务';

    const toolsUsed = Array.from(
      new Set(older.filter((m) => m.role === 'tool' && m.toolName).map((m) => m.toolName!)),
    );

    const editOkMsgs = older.filter(
      (m) => m.role === 'tool' && m.toolName === 'edit_file' && m.content.startsWith('OK:'),
    );
    const editSummary = editOkMsgs.length
      ? editOkMsgs.map((m) => m.content.replace(/^OK:\s*/, '').slice(0, 90)).join('；')
      : '尚未修改代码';

    const testMsgs = older.filter((m) => m.role === 'tool' && m.toolName === 'run_test');
    const lastTest = testMsgs[testMsgs.length - 1];
    let testStatus = '尚未执行测试';
    if (lastTest) {
      if (lastTest.content.includes('2 passed')) {
        testStatus = '已通过（2 passed）';
      } else if (lastTest.content.includes('FAILED') || lastTest.content.includes('1 failed')) {
        testStatus = '已复现失败（1 failed, 1 passed）';
      } else {
        testStatus = '已执行测试';
      }
    }

    const updatedIssue = older.some(
      (m) =>
        m.role === 'tool' &&
        m.toolName === 'mcp__issue_tracker__update_issue_status' &&
        !m.content.startsWith('Error:'),
    );

    const remaining: string[] = [];
    if (!editOkMsgs.length) remaining.push('修改根因代码');
    if (testStatus !== '已通过（2 passed）') remaining.push('运行回归测试验证通过');
    if (!updatedIssue) remaining.push('通过 MCP 更新 Issue 状态');
    const nextStep = remaining.length
      ? remaining.join(' → ')
      : '全部修复与验证已完成，向用户汇总结果';

    return [
      '【/compact 上下文交接摘要】',
      `- 核心目标：${userGoal}`,
      `- 已执行工具（压缩清理 ${older.length} 条早期消息）：${toolsUsed.length ? toolsUsed.join(', ') : '无'}`,
      `- 已修改内容：${editSummary}`,
      `- 最近测试结果：${testStatus}`,
      `- 剩余任务：${nextStep}`,
    ].join('\n');
  }

  reset(): void {
    this.messages = [];
    this.lastCompactDiff = null;
  }

  /**
   * 撤销到指定消息之前：移除 targetMessageId 及其后的所有消息，返回被撤销的消息（若存在）。
   */
  restoreMessages(messages: Message[], lastCompactDiff: CompactDiff | null = null): void {
    this.messages = messages.map((m) => ({ ...m }));
    this.lastCompactDiff = lastCompactDiff;
  }
}
