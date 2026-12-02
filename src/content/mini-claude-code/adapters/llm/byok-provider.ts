import type {
  ByokConfig,
  LLMProvider,
  LLMResponse,
  Message,
  ToolCall,
  ToolDefinition,
} from '../../core/types';

export const DEFAULT_BYOK_CONFIG: ByokConfig = {
  provider: 'openai',
  apiKey: '',
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
};

const STORAGE_KEY = 'mini_claude_byok_config_v1';

export function loadByokConfig(): ByokConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BYOK_CONFIG };
    return { ...DEFAULT_BYOK_CONFIG, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_BYOK_CONFIG };
  }
}

export function saveByokConfig(cfg: ByokConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

export class ByokProvider implements LLMProvider {
  name: string;

  constructor(private config: ByokConfig) {
    this.name = `BYOK (${config.provider}:${config.model})`;
  }

  async chat(
    systemPrompt: string,
    messages: Message[],
    tools: ToolDefinition[],
  ): Promise<LLMResponse> {
    if (!this.config.apiKey.trim()) {
      throw new Error('请先点击右上角「BYOK 设置」填入你自己的 API Key，或切换回「MOCK 模式」。');
    }

    if (this.config.provider === 'gemini') {
      return this.callGemini(systemPrompt, messages, tools);
    }
    if (this.config.provider === 'anthropic') {
      return this.callAnthropic(systemPrompt, messages, tools);
    }
    return this.callOpenAICompatible(systemPrompt, messages, tools);
  }

  private async callOpenAICompatible(
    systemPrompt: string,
    messages: Message[],
    tools: ToolDefinition[],
  ): Promise<LLMResponse> {
    const base = this.config.baseUrl.replace(/\/+$/, '');
    const apiMessages: Array<Record<string, unknown>> = [{ role: 'system', content: systemPrompt }];

    for (const m of messages) {
      if (m.role === 'tool') {
        apiMessages.push({
          role: 'tool',
          tool_call_id: m.toolCallId || 'call_0',
          content: m.content,
        });
      } else if (m.role === 'assistant' && m.toolCalls?.length) {
        apiMessages.push({
          role: 'assistant',
          content: m.content || null,
          tool_calls: m.toolCalls.map((tc) => ({
            id: tc.id,
            type: 'function',
            function: { name: tc.name, arguments: JSON.stringify(tc.arguments) },
          })),
        });
      } else {
        apiMessages.push({ role: m.role, content: m.content });
      }
    }

    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: apiMessages,
        tools: tools.map((t) => ({
          type: 'function',
          function: {
            name: t.name,
            description: t.description,
            parameters: t.parameters,
          },
        })),
      }),
    });

    if (!res.ok) {
      throw new Error(`OpenAI 兼容接口报错 (${res.status}): ${await res.text()}`);
    }

    const data = await res.json();
    const choice = data.choices?.[0]?.message;
    const toolCalls: ToolCall[] | undefined = choice?.tool_calls?.map(
      (tc: { id: string; function: { name: string; arguments: string } }) => ({
        id: tc.id,
        name: tc.function.name,
        arguments: safeJsonParse(tc.function.arguments),
      }),
    );

    return {
      thought: toolCalls?.length ? choice?.content || undefined : undefined,
      content: toolCalls?.length ? undefined : choice?.content || '',
      toolCalls,
    };
  }

  private async callGemini(
    systemPrompt: string,
    messages: Message[],
    tools: ToolDefinition[],
  ): Promise<LLMResponse> {
    const model = this.config.model || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      this.config.apiKey.trim(),
    )}`;

    const contents = messages.map((m) => {
      if (m.role === 'tool') {
        return {
          role: 'user',
          parts: [
            {
              functionResponse: {
                name: m.toolName || 'tool',
                response: { result: m.content },
              },
            },
          ],
        };
      }
      if (m.role === 'assistant' && m.toolCalls?.length) {
        const parts: Array<Record<string, unknown>> = [];
        if (m.content) parts.push({ text: m.content });
        for (const tc of m.toolCalls) {
          parts.push({ functionCall: { name: tc.name, args: tc.arguments } });
        }
        return { role: 'model', parts };
      }
      return {
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      };
    });

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        tools: [
          {
            functionDeclarations: tools.map((t) => ({
              name: t.name,
              description: t.description,
              parameters: t.parameters,
            })),
          },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini API 报错 (${res.status}): ${await res.text()}`);
    }

    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const textParts: string[] = [];
    const toolCalls: ToolCall[] = [];

    for (const part of parts) {
      if (part.text) textParts.push(part.text);
      if (part.functionCall) {
        toolCalls.push({
          id: `gemini_${Date.now()}_${toolCalls.length}`,
          name: part.functionCall.name,
          arguments: part.functionCall.args ?? {},
        });
      }
    }

    const joined = textParts.join('\n').trim();
    return {
      thought: toolCalls.length ? joined || undefined : undefined,
      content: toolCalls.length ? undefined : joined,
      toolCalls: toolCalls.length ? toolCalls : undefined,
    };
  }

  private async callAnthropic(
    systemPrompt: string,
    messages: Message[],
    tools: ToolDefinition[],
  ): Promise<LLMResponse> {
    const apiMessages = messages.map((m) => {
      if (m.role === 'tool') {
        return {
          role: 'user',
          content: [
            {
              type: 'tool_result',
              tool_use_id: m.toolCallId || 'toolu_0',
              content: m.content,
            },
          ],
        };
      }
      if (m.role === 'assistant' && m.toolCalls?.length) {
        const blocks: Array<Record<string, unknown>> = [];
        if (m.content) blocks.push({ type: 'text', text: m.content });
        for (const tc of m.toolCalls) {
          blocks.push({ type: 'tool_use', id: tc.id, name: tc.name, input: tc.arguments });
        }
        return { role: 'assistant', content: blocks };
      }
      return { role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content };
    });

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey.trim(),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: this.config.model || 'claude-3-5-sonnet-latest',
        max_tokens: 1024,
        system: systemPrompt,
        messages: apiMessages,
        tools: tools.map((t) => ({
          name: t.name,
          description: t.description,
          input_schema: t.parameters,
        })),
      }),
    });

    if (!res.ok) {
      throw new Error(`Anthropic API 报错 (${res.status}): ${await res.text()}`);
    }

    const data = await res.json();
    const blocks = data.content ?? [];
    const texts: string[] = [];
    const toolCalls: ToolCall[] = [];

    for (const b of blocks) {
      if (b.type === 'text') texts.push(b.text);
      if (b.type === 'tool_use') {
        toolCalls.push({ id: b.id, name: b.name, arguments: b.input ?? {} });
      }
    }

    const joined = texts.join('\n').trim();
    return {
      thought: toolCalls.length ? joined || undefined : undefined,
      content: toolCalls.length ? undefined : joined,
      toolCalls: toolCalls.length ? toolCalls : undefined,
    };
  }
}

function safeJsonParse(str: string): Record<string, unknown> {
  try {
    return JSON.parse(str || '{}');
  } catch {
    return {};
  }
}
