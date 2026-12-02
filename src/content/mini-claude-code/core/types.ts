export type MessageRole = 'system' | 'user' | 'assistant' | 'tool';

export interface ToolParameterSchema {
  type: 'object';
  properties: Record<string, { type: string; description: string; enum?: string[] }>;
  required?: string[];
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: ToolParameterSchema;
  source: 'builtin' | 'skill' | 'mcp';
  requiresApproval?: boolean;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  toolCalls?: ToolCall[];
  toolCallId?: string;
  toolName?: string;
  timestamp: number;
  isSummary?: boolean;
}

export interface ContextSegment {
  id: 'system' | 'memory' | 'skills' | 'tools' | 'history';
  label: string;
  color: string;
  tokens: number;
  content: string;
  meta?: string;
}

export interface ContextSnapshot {
  segments: ContextSegment[];
  totalTokens: number;
  maxTokens: number;
  usageRatio: number;
  resolvedReferences: Array<{ from: string; to: string }>;
  rawPayload: {
    system: string;
    tools: Array<{ name: string; description: string; parameters: ToolParameterSchema }>;
    messages: Message[];
  };
}

export interface CompactDiff {
  timestamp: number;
  beforeTokens: number;
  afterTokens: number;
  savedTokens: number;
  removedMessageCount: number;
  summaryText: string;
  beforeMessages: Message[];
  afterMessages: Message[];
}

export interface SkillMeta {
  name: string;
  description: string;
  status: 'dormant' | 'active';
  bodyTokens: number;
}

export interface SkillDocument extends SkillMeta {
  body: string;
  raw: string;
}

export interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: number;
  result?: unknown;
  error?: { code: number; message: string };
}

export interface McpLogEntry {
  id: string;
  timestamp: number;
  direction: 'client->server' | 'server->client';
  method: string;
  payload: JsonRpcRequest | JsonRpcResponse;
}

export interface FileEntry {
  path: string;
  content: string;
  previousContent?: string;
  modified?: boolean;
}

export type AgentEventType =
  | 'step_start'
  | 'llm_thought'
  | 'tool_call'
  | 'approval_required'
  | 'tool_result'
  | 'skill_loaded'
  | 'context_compacted'
  | 'final_answer'
  | 'error';

export interface AgentEvent {
  id: string;
  step: number;
  type: AgentEventType;
  timestamp: number;
  title: string;
  detail?: string;
  payload?: unknown;
  source?: 'builtin' | 'skill' | 'mcp';
}

export interface LLMResponse {
  thought?: string;
  content?: string;
  toolCalls?: ToolCall[];
}

export interface LLMProvider {
  name: string;
  chat(
    systemPrompt: string,
    messages: Message[],
    tools: ToolDefinition[],
    step: number,
  ): Promise<LLMResponse>;
  summarize?(messages: Message[]): Promise<string>;
}

export interface ByokConfig {
  provider: 'openai' | 'gemini' | 'anthropic';
  apiKey: string;
  baseUrl: string;
  model: string;
}
