import { describe, expect, it } from 'vitest';
import { VirtualFS } from './adapters/fs/virtual-fs';
import { MockScriptProvider } from './adapters/llm/mock-provider';
import { InMemoryMcpClient, InMemoryMcpServer } from './adapters/mcp/in-memory-mcp';
import { AgentLoop } from './core/agent-loop';
import { ContextManager } from './core/context-manager';
import { SkillRegistry } from './core/skill-registry';
import type { AgentEvent } from './core/types';
import agentsMd from './assets/workspace/AGENTS.md?raw';
import claudeMd from './assets/workspace/CLAUDE.md?raw';
import orderPy from './assets/workspace/order.py?raw';
import testOrderPy from './assets/workspace/test_order.py?raw';
import bugFixSkillMd from './assets/skills/bug-fix-sop.md?raw';

/**
 * 实验台内核的单元测试。原仓库就有这 6 条，迁进 vislab 时保留下来 ——
 * 页面上看到的是「演示」，这里守住的是「演示背后那套循环真的按规则跑」。
 */
describe('Mini Claude Code Core Engine', () => {
  it('resolves @AGENTS.md reference inside CLAUDE.md automatically', () => {
    const fs = new VirtualFS({
      'CLAUDE.md': '@AGENTS.md',
      'AGENTS.md': '# Team Rules\nAlways run tests before finishing.',
    });
    const ctx = new ContextManager(4000);
    const snap = ctx.buildSnapshot(fs, '', []);

    expect(snap.resolvedReferences).toEqual([{ from: 'CLAUDE.md', to: 'AGENTS.md' }]);
    const memSeg = snap.segments.find((s) => s.id === 'memory');
    expect(memSeg?.content).toContain('Always run tests before finishing.');
  });

  it('loads skills progressively (dormant index -> active body)', () => {
    const registry = new SkillRegistry([
      '---\nname: bug-fix\ndescription: Fix bugs step by step\n---\n# Full SOP Body',
    ]);

    expect(registry.listMeta()[0]?.status).toBe('dormant');
    expect(registry.buildIndexPrompt()).toContain('bug-fix');
    expect(registry.buildIndexPrompt()).not.toContain('Full SOP Body');

    const loaded = registry.loadSkill('bug-fix');
    expect(loaded.ok).toBe(true);
    expect(loaded.content).toContain('Full SOP Body');
    expect(registry.listMeta()[0]?.status).toBe('active');
  });

  it('performs MCP JSON-RPC 2.0 handshake, tool discovery, and tool call', async () => {
    const server = new InMemoryMcpServer();
    const client = new InMemoryMcpClient(server);
    client.connect();

    const tools = client.getToolDefinitions();
    expect(tools.some((t) => t.name === 'mcp__issue_tracker__query_issue_db')).toBe(true);

    const result = await client.callTool('mcp__issue_tracker__query_issue_db', {
      issue_id: '402',
    });
    expect(result).toContain('402');
    expect(client.getLogs().length).toBeGreaterThanOrEqual(6);
  });

  it('compacts older messages and reduces token usage', async () => {
    const fs = new VirtualFS({ 'CLAUDE.md': '@AGENTS.md', 'AGENTS.md': 'Rules' });
    const ctx = new ContextManager(4000);
    ctx.addMessage({ role: 'user', content: '请修复 Issue #402' });
    ctx.addMessage({ role: 'tool', toolName: 'run_test', content: 'ERROR '.repeat(200) });
    ctx.addMessage({ role: 'assistant', content: '正在分析报错...' });
    ctx.addMessage({ role: 'tool', toolName: 'read_file', content: 'print("hello")' });

    const diff = await ctx.compact(fs, '', []);
    expect(diff).not.toBeNull();
    if (!diff) return;
    expect(diff.afterTokens).toBeLessThan(diff.beforeTokens);
    expect(diff.summaryText).toContain('/compact');
    expect(diff.afterMessages[0]?.role).toBe('user');
    expect(diff.afterMessages[0]?.isSummary).toBe(true);
  });

  it('keeps complete assistant(toolCalls) + tool interaction unit intact when compacting', async () => {
    const fs = new VirtualFS({ 'CLAUDE.md': '@AGENTS.md', 'AGENTS.md': 'Rules' });
    const ctx = new ContextManager(4000);
    ctx.addMessage({ role: 'user', content: '修复 Issue #402' });
    ctx.addMessage({
      role: 'assistant',
      content: '先读代码并跑测试',
      toolCalls: [
        { id: 'c1', name: 'read_file', arguments: { path: 'order.py' } },
        { id: 'c2', name: 'run_test', arguments: { target: 'test_order.py' } },
      ],
    });
    ctx.addMessage({ role: 'tool', toolCallId: 'c1', toolName: 'read_file', content: 'code' });
    ctx.addMessage({ role: 'tool', toolCallId: 'c2', toolName: 'run_test', content: '1 failed' });

    const diff = await ctx.compact(fs, '', []);
    expect(diff).not.toBeNull();
    // summary(user) + assistant(toolCalls) + 2 tool results -> 不应产生孤立 tool 消息
    expect(diff?.afterMessages.map((m) => m.role)).toEqual(['user', 'assistant', 'tool', 'tool']);
  });

  it('completes full bug-fix loop cleanly without duplicate edit_file even when autoCompact triggers', async () => {
    const fs = new VirtualFS({
      'CLAUDE.md': claudeMd,
      'AGENTS.md': agentsMd,
      'order.py': orderPy,
      'test_order.py': testOrderPy,
    });
    const skills = new SkillRegistry([bugFixSkillMd]);
    const mcpServer = new InMemoryMcpServer();
    const mcpClient = new InMemoryMcpClient(mcpServer);
    mcpClient.connect();

    // 设低水位确保中途触发自动 /compact
    const ctx = new ContextManager(1400);
    const loop = new AgentLoop(ctx, skills, fs, mcpClient);
    const provider = new MockScriptProvider();
    const events: AgentEvent[] = [];

    const result = await loop.run(
      '线上报了 Issue #402，商品打 8 折金额算错了，请按项目规范排查并修复。',
      provider,
      {
        onEvent: (e) => events.push(e),
        onContextChange: () => {},
      },
      { maxSteps: 8, autoCompact: true, requireApproval: false },
    );

    expect(events.some((e) => e.type === 'context_compacted')).toBe(true);
    expect(events.some((e) => e.type === 'error')).toBe(false);
    const editCalls = events.filter((e) => e.type === 'tool_call' && e.title.includes('edit_file'));
    expect(editCalls).toHaveLength(1);
    expect(result).toContain('order.py');
    expect(fs.readFile('order.py')).toContain('price * (1 - discount)');
  });
});
