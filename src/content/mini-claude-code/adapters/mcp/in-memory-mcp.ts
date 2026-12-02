import type { McpBridge } from '../../core/agent-loop';
import type {
  JsonRpcRequest,
  JsonRpcResponse,
  McpLogEntry,
  ToolDefinition,
} from '../../core/types';

interface IssueRecord {
  id: string;
  title: string;
  severity: string;
  status: 'OPEN' | 'RESOLVED';
  description: string;
  repro: string;
}

const INITIAL_ISSUES: IssueRecord[] = [
  {
    id: '402',
    title: '商品打 8 折（discount=0.2）时实付金额算成了 20 元',
    severity: 'P1-High',
    status: 'OPEN',
    description: '用户反馈原价 100 元商品使用 20% 折扣券后，结算价变成 20 元而非 80 元。',
    repro: '调用 order.py 中的 calc_final_price(100.0, 0.2) 返回 20.0，预期 80.0。',
  },
];

/**
 * 内存版 MCP Server：严格遵循 JSON-RPC 2.0 规范处理 initialize / tools/list / tools/call
 */
export class InMemoryMcpServer {
  readonly serverName = 'issue_tracker';
  private issues: IssueRecord[] = [];

  constructor() {
    this.reset();
  }

  reset(): void {
    this.issues = INITIAL_ISSUES.map((i) => ({ ...i }));
  }

  getIssues(): IssueRecord[] {
    return this.issues.map((i) => ({ ...i }));
  }

  handleRequest(req: JsonRpcRequest): JsonRpcResponse {
    if (req.method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id: req.id,
        result: {
          protocolVersion: '2024-11-05',
          serverInfo: { name: this.serverName, version: '1.0.0' },
          capabilities: { tools: {} },
        },
      };
    }

    if (req.method === 'tools/list') {
      return {
        jsonrpc: '2.0',
        id: req.id,
        result: {
          tools: [
            {
              name: 'query_issue_db',
              description: '从 Issue 系统查询指定 Issue 编号的详情与复现步骤',
              inputSchema: {
                type: 'object',
                properties: {
                  issue_id: { type: 'string', description: 'Issue 编号，例如 402' },
                },
                required: ['issue_id'],
              },
            },
            {
              name: 'update_issue_status',
              description: '更新 Issue 系统中指定 Issue 的状态（OPEN / RESOLVED）',
              inputSchema: {
                type: 'object',
                properties: {
                  issue_id: { type: 'string', description: 'Issue 编号' },
                  status: { type: 'string', description: '目标状态', enum: ['OPEN', 'RESOLVED'] },
                },
                required: ['issue_id', 'status'],
              },
            },
          ],
        },
      };
    }

    if (req.method === 'tools/call') {
      const params = req.params as { name: string; arguments?: Record<string, unknown> };
      const toolArgs = params.arguments ?? {};

      if (params.name === 'query_issue_db') {
        const id = String(toolArgs.issue_id ?? '').replace(/^#/, '');
        const found = this.issues.find((i) => i.id === id);
        if (!found) {
          return {
            jsonrpc: '2.0',
            id: req.id,
            result: { content: [{ type: 'text', text: `未找到 Issue #${id}` }] },
          };
        }
        return {
          jsonrpc: '2.0',
          id: req.id,
          result: { content: [{ type: 'text', text: JSON.stringify(found, null, 2) }] },
        };
      }

      if (params.name === 'update_issue_status') {
        const id = String(toolArgs.issue_id ?? '').replace(/^#/, '');
        const status = toolArgs.status === 'RESOLVED' ? 'RESOLVED' : 'OPEN';
        const found = this.issues.find((i) => i.id === id);
        if (!found) {
          return {
            jsonrpc: '2.0',
            id: req.id,
            result: { content: [{ type: 'text', text: `未找到 Issue #${id}` }] },
          };
        }
        found.status = status;
        return {
          jsonrpc: '2.0',
          id: req.id,
          result: {
            content: [{ type: 'text', text: `已将 Issue 系统中的 #${id} 状态更新为 ${status}。` }],
          },
        };
      }

      return {
        jsonrpc: '2.0',
        id: req.id,
        error: { code: -32601, message: `Unknown MCP tool: ${params.name}` },
      };
    }

    return {
      jsonrpc: '2.0',
      id: req.id,
      error: { code: -32601, message: `Method not found: ${req.method}` },
    };
  }
}

/**
 * 内存版 MCP Client：负责握手、动态工具发现，并将所有 JSON-RPC 往返报文暴露给可视化面板
 */
export class InMemoryMcpClient implements McpBridge {
  private nextId = 1;
  private discoveredTools: ToolDefinition[] = [];
  private logs: McpLogEntry[] = [];
  private connected = false;

  constructor(
    private server: InMemoryMcpServer,
    private onLog?: (entry: McpLogEntry) => void,
  ) {}

  isConnected(): boolean {
    return this.connected;
  }

  getLogs(): McpLogEntry[] {
    return [...this.logs];
  }

  getToolDefinitions(): ToolDefinition[] {
    return [...this.discoveredTools];
  }

  connect(): void {
    this.logs = [];
    this.discoveredTools = [];

    // 1. JSON-RPC initialize 握手
    this.sendRpc('initialize', {
      clientInfo: { name: 'mini-claude-code', version: '1.0.0' },
    });

    // 2. JSON-RPC tools/list 动态发现外部工具
    const listResp = this.sendRpc('tools/list', {});
    const rawTools =
      (
        listResp.result as {
          tools?: Array<{
            name: string;
            description: string;
            inputSchema: ToolDefinition['parameters'];
          }>;
        }
      )?.tools ?? [];

    this.discoveredTools = rawTools.map((t) => ({
      name: `mcp__${this.server.serverName}__${t.name}`,
      description: `[MCP:${this.server.serverName}] ${t.description}`,
      parameters: t.inputSchema,
      source: 'mcp',
      requiresApproval: false,
    }));

    this.connected = true;
  }

  async callTool(fullToolName: string, args: Record<string, unknown>): Promise<string> {
    const prefix = `mcp__${this.server.serverName}__`;
    const rawName = fullToolName.startsWith(prefix)
      ? fullToolName.slice(prefix.length)
      : fullToolName;

    const resp = this.sendRpc('tools/call', { name: rawName, arguments: args });
    if (resp.error) {
      return `MCP Error (${resp.error.code}): ${resp.error.message}`;
    }
    const content = (resp.result as { content?: Array<{ text: string }> })?.content;
    return content?.map((c) => c.text).join('\n') ?? JSON.stringify(resp.result);
  }

  private sendRpc(method: string, params?: Record<string, unknown>): JsonRpcResponse {
    const req: JsonRpcRequest = {
      jsonrpc: '2.0',
      id: this.nextId++,
      method,
      params,
    };
    this.recordLog('client->server', method, req);
    const resp = this.server.handleRequest(req);
    this.recordLog('server->client', method, resp);
    return resp;
  }

  private recordLog(
    direction: McpLogEntry['direction'],
    method: string,
    payload: JsonRpcRequest | JsonRpcResponse,
  ): void {
    const entry: McpLogEntry = {
      id: `mcp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      direction,
      method,
      payload,
    };
    this.logs.push(entry);
    this.onLog?.(entry);
  }

  reset(): void {
    this.server.reset();
    this.nextId = 1;
    this.connect();
  }
}
