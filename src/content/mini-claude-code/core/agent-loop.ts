import { ContextManager } from './context-manager';
import { SkillRegistry } from './skill-registry';
import type { AgentEvent, CompactDiff, LLMProvider, ToolCall, ToolDefinition } from './types';

export interface WorkspaceToolsExecutor {
  readFile(path: string): string | undefined;
  editFile(path: string, oldStr: string, newStr: string): { ok: boolean; message: string };
  runTest(): { ok: boolean; output: string };
}

export interface McpBridge {
  getToolDefinitions(): ToolDefinition[];
  callTool(toolName: string, args: Record<string, unknown>): Promise<string>;
}

export interface AgentLoopHooks {
  onEvent: (event: AgentEvent) => void;
  onContextChange: () => void;
  onCompact?: (diff: CompactDiff) => void;
  requestApproval?: (call: ToolCall) => Promise<boolean>;
  waitForNextStep?: (stepLabel: string) => Promise<void>;
}

export const BUILTIN_TOOLS: ToolDefinition[] = [
  {
    name: 'read_file',
    description: '读取工作区中的文件内容（如 order.py、test_order.py、AGENTS.md）',
    source: 'builtin',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: '要读取的文件路径' },
      },
      required: ['path'],
    },
  },
  {
    name: 'edit_file',
    description: '精确替换工作区文件中的指定代码片段',
    source: 'builtin',
    requiresApproval: true,
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: '文件路径' },
        old_str: { type: 'string', description: '原代码片段' },
        new_str: { type: 'string', description: '替换后的新代码片段' },
      },
      required: ['path', 'old_str', 'new_str'],
    },
  },
  {
    name: 'run_test',
    description: '在模拟终端中执行 pytest 单元测试并输出详细日志',
    source: 'builtin',
    requiresApproval: true,
    parameters: {
      type: 'object',
      properties: {
        target: { type: 'string', description: '测试文件名（可选）' },
      },
    },
  },
  {
    name: 'load_skill',
    description: '两阶段渐进式加载：按名称读取指定 Skill 的完整 SKILL.md 操作指南',
    source: 'skill',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Skill 名称，例如 bug-fix-sop' },
      },
      required: ['name'],
    },
  },
];

export class AgentLoop {
  constructor(
    private context: ContextManager,
    private skills: SkillRegistry,
    private fs: WorkspaceToolsExecutor,
    private mcp: McpBridge,
  ) {}

  getAllTools(): ToolDefinition[] {
    return [...BUILTIN_TOOLS, ...this.mcp.getToolDefinitions()];
  }

  async run(
    userInput: string,
    provider: LLMProvider,
    hooks: AgentLoopHooks,
    options: { maxSteps?: number; autoCompact?: boolean; requireApproval?: boolean } = {},
  ): Promise<string> {
    const maxSteps = options.maxSteps ?? 8;
    const autoCompact = options.autoCompact ?? true;
    const requireApproval = options.requireApproval ?? true;

    this.context.addMessage({ role: 'user', content: userInput });
    hooks.onContextChange();

    for (let step = 1; step <= maxSteps; step++) {
      if (hooks.waitForNextStep) {
        await hooks.waitForNextStep(`第 ${step} 轮推理（Think & Decide）`);
      }

      const allTools = this.getAllTools();
      let snapshot = this.context.buildSnapshot(this.fs, this.skills.buildIndexPrompt(), allTools);

      // 自动上下文压缩检查（超过 82% 水位自动触发）
      if (autoCompact && snapshot.usageRatio >= 0.82 && this.context.getMessages().length > 2) {
        const diff = await this.context.compact(
          this.fs,
          this.skills.buildIndexPrompt(),
          allTools,
          provider.summarize ? (older) => provider.summarize!(older) : undefined,
        );
        if (diff) {
          hooks.onCompact?.(diff);
          hooks.onEvent(
            this.makeEvent(
              step,
              'context_compacted',
              '自动触发 /compact 上下文压缩',
              `Token 从 ${diff.beforeTokens} 降至 ${diff.afterTokens}（节省 ${diff.savedTokens}）`,
              diff,
            ),
          );
          hooks.onContextChange();
          snapshot = this.context.buildSnapshot(this.fs, this.skills.buildIndexPrompt(), allTools);
        }
      }

      hooks.onEvent(
        this.makeEvent(
          step,
          'step_start',
          `第 ${step} 轮 Agent 循环开始`,
          `当前上下文 ${snapshot.totalTokens} / ${snapshot.maxTokens} Tokens`,
        ),
      );

      let response;
      try {
        response = await provider.chat(
          snapshot.rawPayload.system,
          this.context.getMessages(),
          allTools,
          step,
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        hooks.onEvent(this.makeEvent(step, 'error', '模型调用失败', msg));
        return `调用失败：${msg}`;
      }

      if (response.thought) {
        hooks.onEvent(
          this.makeEvent(step, 'llm_thought', 'LLM 内部推理 (Think)', response.thought),
        );
      }

      // 无工具调用 -> 退出循环，输出最终答复
      if (!response.toolCalls || response.toolCalls.length === 0) {
        const finalContent = response.content || '任务已完成。';
        this.context.addMessage({ role: 'assistant', content: finalContent });
        hooks.onEvent(
          this.makeEvent(step, 'final_answer', '输出最终答复 (Final Answer)', finalContent),
        );
        hooks.onContextChange();
        return finalContent;
      }

      // 记录 assistant 发起的工具调用
      this.context.addMessage({
        role: 'assistant',
        content: response.thought || response.content || '',
        toolCalls: response.toolCalls,
      });
      hooks.onContextChange();

      // 依次执行工具调用
      for (const call of response.toolCalls) {
        const toolDef = allTools.find((t) => t.name === call.name);
        const source = toolDef?.source ?? (call.name.startsWith('mcp__') ? 'mcp' : 'builtin');

        hooks.onEvent(
          this.makeEvent(
            step,
            'tool_call',
            `调用工具: ${call.name}`,
            JSON.stringify(call.arguments, null, 2),
            call,
            source,
          ),
        );

        // 高危工具人工审批（模拟 Claude Code 权限确认）
        if (requireApproval && toolDef?.requiresApproval && hooks.requestApproval) {
          hooks.onEvent(
            this.makeEvent(
              step,
              'approval_required',
              `等待人工审批: ${call.name}`,
              '高危操作需用户确认后执行',
              call,
              source,
            ),
          );
          const approved = await hooks.requestApproval(call);
          if (!approved) {
            const deniedMsg = `用户拒绝执行工具 ${call.name}。请调整方案或向用户说明。`;
            this.context.addMessage({
              role: 'tool',
              toolCallId: call.id,
              toolName: call.name,
              content: deniedMsg,
            });
            hooks.onEvent(
              this.makeEvent(
                step,
                'tool_result',
                `已拒绝: ${call.name}`,
                deniedMsg,
                undefined,
                source,
              ),
            );
            hooks.onContextChange();
            continue;
          }
        }

        const resultText = await this.executeTool(call, step, hooks);
        this.context.addMessage({
          role: 'tool',
          toolCallId: call.id,
          toolName: call.name,
          content: resultText,
        });
        hooks.onEvent(
          this.makeEvent(
            step,
            'tool_result',
            `工具返回 (Observe): ${call.name}`,
            resultText,
            undefined,
            source,
          ),
        );
        hooks.onContextChange();
      }
    }

    const timeoutMsg = `已达到最大循环步数上限 (${maxSteps})，自动中止以防死循环。`;
    hooks.onEvent(this.makeEvent(maxSteps, 'error', '达到最大步数限制', timeoutMsg));
    return timeoutMsg;
  }

  private async executeTool(call: ToolCall, step: number, hooks: AgentLoopHooks): Promise<string> {
    const args = call.arguments || {};

    if (call.name === 'read_file') {
      const path = String(args.path ?? '');
      const content = this.fs.readFile(path);
      return content !== undefined ? content : `Error: 文件 "${path}" 不存在`;
    }

    if (call.name === 'edit_file') {
      const res = this.fs.editFile(
        String(args.path ?? ''),
        String(args.old_str ?? ''),
        String(args.new_str ?? ''),
      );
      return res.message;
    }

    if (call.name === 'run_test') {
      const res = this.fs.runTest();
      return res.output;
    }

    if (call.name === 'load_skill') {
      const res = this.skills.loadSkill(String(args.name ?? ''));
      if (res.ok && res.skill) {
        hooks.onEvent(
          this.makeEvent(
            step,
            'skill_loaded',
            `Skill 已按需注入: ${res.skill.name}`,
            `正文约 +${res.skill.bodyTokens} Tokens 已进入上下文`,
            res.skill,
            'skill',
          ),
        );
      }
      return res.content;
    }

    if (call.name.startsWith('mcp__')) {
      return await this.mcp.callTool(call.name, args);
    }

    return `Error: 未知工具 "${call.name}"`;
  }

  private makeEvent(
    step: number,
    type: AgentEvent['type'],
    title: string,
    detail?: string,
    payload?: unknown,
    source?: AgentEvent['source'],
  ): AgentEvent {
    return {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      step,
      type,
      timestamp: Date.now(),
      title,
      detail,
      payload,
      source,
    };
  }
}
