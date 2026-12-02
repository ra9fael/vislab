import type { LLMProvider, LLMResponse, Message, ToolDefinition } from '../../core/types';

export interface MockProgressState {
  originalGoal: string;
  loadedSkill: boolean;
  queriedIssue: boolean;
  readOrder: boolean;
  reproducedFail: boolean;
  editedOrder: boolean;
  verifiedPass: boolean;
  updatedIssue: boolean;
}

/**
 * 课堂单步演示剧本引擎（零 API Key、离线不翻车）：
 * 完整串联 Skill 两阶段加载 + MCP 查单 -> 读代码与跑测试 -> 修复代码 -> 回归验证 -> MCP 更新状态
 *
 * 执行进度独立于聊天历史保存，确保中途触发 /compact 压缩旧消息后也不会遗忘进度或重复修改代码。
 */
export class MockScriptProvider implements LLMProvider {
  name = 'Classroom Mock Script';

  private progress: MockProgressState = this.createInitialProgress();

  private createInitialProgress(): MockProgressState {
    return {
      originalGoal: '',
      loadedSkill: false,
      queriedIssue: false,
      readOrder: false,
      reproducedFail: false,
      editedOrder: false,
      verifiedPass: false,
      updatedIssue: false,
    };
  }

  reset(): void {
    this.progress = this.createInitialProgress();
  }

  restoreProgress(state: MockProgressState): void {
    this.progress = { ...state };
  }

  getProgress(): MockProgressState {
    return { ...this.progress };
  }

  private syncProgressFromMessages(messages: Message[]): void {
    for (const m of messages) {
      if (m.role === 'user' && !m.isSummary && !this.progress.originalGoal) {
        this.progress.originalGoal = m.content;
      }
      if (m.role === 'tool' && m.toolName) {
        if (m.toolName === 'load_skill' && !m.content.startsWith('Error:')) {
          this.progress.loadedSkill = true;
        }
        if (
          m.toolName === 'mcp__issue_tracker__query_issue_db' &&
          !m.content.startsWith('Error:')
        ) {
          this.progress.queriedIssue = true;
        }
        if (m.toolName === 'read_file' && !m.content.startsWith('Error:')) {
          this.progress.readOrder = true;
        }
        if (m.toolName === 'run_test') {
          if (m.content.includes('2 passed')) {
            this.progress.verifiedPass = true;
          } else if (m.content.includes('FAILED') || m.content.includes('1 failed')) {
            this.progress.reproducedFail = true;
          }
        }
        if (m.toolName === 'edit_file' && m.content.startsWith('OK:')) {
          this.progress.editedOrder = true;
        }
        if (
          m.toolName === 'mcp__issue_tracker__update_issue_status' &&
          !m.content.startsWith('Error:')
        ) {
          this.progress.updatedIssue = true;
        }
      }
    }
  }

  async chat(
    _systemPrompt: string,
    messages: Message[],
    _tools: ToolDefinition[],
    step: number,
  ): Promise<LLMResponse> {
    await new Promise((r) => setTimeout(r, 320));

    this.syncProgressFromMessages(messages);

    const lastUser =
      this.progress.originalGoal ||
      [...messages].reverse().find((m) => m.role === 'user' && !m.isSummary)?.content ||
      '修复 Issue #402 折扣 Bug';

    // 1. 先触发 Skill 渐进加载 + MCP 查询 Issue 系统
    if (!this.progress.loadedSkill || !this.progress.queriedIssue) {
      return {
        thought:
          '我看到上下文的 Skill 摘要里有 `bug-fix-sop`，且用户要求修复线上 Issue #402。先按需加载该 Skill 获取标准排错流程，并同步通过 MCP 外部工具查询 #402 详情。',
        toolCalls: [
          {
            id: `call_skill_${step}`,
            name: 'load_skill',
            arguments: { name: 'bug-fix-sop' },
          },
          {
            id: `call_mcp_query_${step}`,
            name: 'mcp__issue_tracker__query_issue_db',
            arguments: { issue_id: '402' },
          },
        ],
      };
    }

    // 2. 已加载 Skill 和 Issue 详情 -> 读源码 + 跑测试复现 Bug
    if (!this.progress.readOrder) {
      return {
        thought:
          '已拿到 `bug-fix-sop` 操作手册和 Issue #402 复现信息（calc_final_price(100.0, 0.2) 返回 20.0）。按照 AGENTS.md 规范，先读取 order.py 并运行 pytest 复现失败。',
        toolCalls: [
          {
            id: `call_read_${step}`,
            name: 'read_file',
            arguments: { path: 'order.py' },
          },
          {
            id: `call_test_fail_${step}`,
            name: 'run_test',
            arguments: { target: 'test_order.py' },
          },
        ],
      };
    }

    // 3. 看到测试报错 -> 精准修改 order.py
    if (!this.progress.editedOrder) {
      return {
        thought:
          '根因已确认：order.py 第 10 行写成了 `price * discount`，当 discount=0.2（减免 20%）时算成了 20.0，应改为 `price * (1 - discount)`。现在发起 edit_file 修复。',
        toolCalls: [
          {
            id: `call_edit_${step}`,
            name: 'edit_file',
            arguments: {
              path: 'order.py',
              old_str: 'return round(price * discount, 2)',
              new_str: 'return round(price * (1 - discount), 2)',
            },
          },
        ],
      };
    }

    // 4. 修改完成 -> 再次运行测试回归验证
    if (!this.progress.verifiedPass) {
      return {
        thought: '代码已修改，按照 AGENTS.md 规范再次执行 pytest 回归验证，确认所有测试用例通过。',
        toolCalls: [
          {
            id: `call_test_pass_${step}`,
            name: 'run_test',
            arguments: { target: 'test_order.py' },
          },
        ],
      };
    }

    // 5. 测试通过 -> 调用 MCP 更新 Issue 状态
    if (!this.progress.updatedIssue) {
      return {
        thought:
          '两个单元测试已全部通过！按照 AGENTS.md 与 Skill 规范，调用 MCP 工具将 Issue 系统中的 #402 标记为 RESOLVED。',
        toolCalls: [
          {
            id: `call_mcp_update_${step}`,
            name: 'mcp__issue_tracker__update_issue_status',
            arguments: { issue_id: '402', status: 'RESOLVED' },
          },
        ],
      };
    }

    // 6. 最终收尾
    return {
      thought: '所有验证与外部状态同步均已完成，可以向用户汇报清晰结果。',
      content: [
        `已完成「${lastUser.slice(0, 32)}」任务：`,
        '1. **按需加载 Skill**：激活了 `bug-fix-sop` 排错操作手册。',
        '2. **MCP 外部联动**：通过 JSON-RPC 查询了 Issue #402，并在修复后将状态更新为 `RESOLVED`。',
        '3. **代码修复与验证**：将 `order.py` 中的 `price * discount` 修正为 `price * (1 - discount)`，`pytest` 2/2 全部通过。',
        '',
        '提示：现在可以点击左上角的 **`/compact 压缩`** 按钮，单独对比上下文压缩前后的 Token 水位与交接摘要！',
      ].join('\n'),
    };
  }
}
