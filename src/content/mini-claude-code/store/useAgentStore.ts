import { create } from 'zustand';
import agentsMd from '../assets/workspace/AGENTS.md?raw';
import claudeMd from '../assets/workspace/CLAUDE.md?raw';
import orderPy from '../assets/workspace/order.py?raw';
import testOrderPy from '../assets/workspace/test_order.py?raw';
import bugFixSkillMd from '../assets/skills/bug-fix-sop.md?raw';
import codeReviewSkillMd from '../assets/skills/code-review.md?raw';

import { AgentLoop } from '../core/agent-loop';
import { ContextManager } from '../core/context-manager';
import { SkillRegistry } from '../core/skill-registry';
import type {
  AgentEvent,
  ByokConfig,
  CompactDiff,
  ContextSnapshot,
  FileEntry,
  McpLogEntry,
  Message,
  SkillMeta,
  ToolCall,
} from '../core/types';
import { VirtualFS } from '../adapters/fs/virtual-fs';
import { InMemoryMcpClient, InMemoryMcpServer } from '../adapters/mcp/in-memory-mcp';
import type { MockProgressState } from '../adapters/llm/mock-provider';
import { MockScriptProvider } from '../adapters/llm/mock-provider';
import { ByokProvider, loadByokConfig, saveByokConfig } from '../adapters/llm/byok-provider';

const INITIAL_WORKSPACE: Record<string, string> = {
  'CLAUDE.md': claudeMd,
  'AGENTS.md': agentsMd,
  'order.py': orderPy,
  'test_order.py': testOrderPy,
};

const fs = new VirtualFS(INITIAL_WORKSPACE);
const skills = new SkillRegistry([bugFixSkillMd, codeReviewSkillMd]);
const mcpServer = new InMemoryMcpServer();
const mcpClient = new InMemoryMcpClient(mcpServer);
mcpClient.connect();

const contextManager = new ContextManager(2400);
const agentLoop = new AgentLoop(contextManager, skills, fs, mcpClient);
const mockProvider = new MockScriptProvider();

interface PendingApproval {
  call: ToolCall;
  resolve: (approved: boolean) => void;
}

interface PendingStep {
  label: string;
  resolve: () => void;
}

interface UndoCheckpoint {
  userMessageId: string;
  prompt: string;
  messagesBefore: Message[];
  eventsBefore: AgentEvent[];
  filesBefore: FileEntry[];
  lastCompactDiffBefore: CompactDiff | null;
  mockProgressBefore: MockProgressState;
}

const checkpoints: UndoCheckpoint[] = [];

interface AgentStoreState {
  mode: 'mock' | 'byok';
  stepByStep: boolean;
  requireApproval: boolean;
  autoCompact: boolean;
  isRunning: boolean;
  byokConfig: ByokConfig;
  messages: Message[];
  events: AgentEvent[];
  files: FileEntry[];
  skillsMeta: SkillMeta[];
  mcpLogs: McpLogEntry[];
  contextSnapshot: ContextSnapshot;
  lastCompactDiff: CompactDiff | null;
  pendingApproval: PendingApproval | null;
  pendingStep: PendingStep | null;
  promptHistory: string[];

  setMode: (mode: 'mock' | 'byok') => void;
  setStepByStep: (val: boolean) => void;
  setRequireApproval: (val: boolean) => void;
  setAutoCompact: (val: boolean) => void;
  updateByokConfig: (cfg: ByokConfig) => void;
  sendPrompt: (prompt: string) => Promise<void>;
  undoUserMessage: (messageId: string) => string | null;
  resolveApproval: (approved: boolean) => void;
  advanceStep: () => void;
  triggerManualCompact: () => Promise<void>;
  resetAll: () => void;
  getSkillRawBody: (name: string) => string;
}

function captureSnapshot() {
  return {
    messages: contextManager.getMessages(),
    files: fs.listFiles(),
    skillsMeta: skills.listMeta(),
    mcpLogs: mcpClient.getLogs(),
    contextSnapshot: contextManager.buildSnapshot(
      fs,
      skills.buildIndexPrompt(),
      agentLoop.getAllTools(),
    ),
    lastCompactDiff: contextManager.getLastCompactDiff(),
  };
}

export const useAgentStore = create<AgentStoreState>((set, get) => ({
  mode: 'mock',
  stepByStep: true,
  requireApproval: true,
  autoCompact: false,
  isRunning: false,
  byokConfig: loadByokConfig(),
  events: [],
  pendingApproval: null,
  pendingStep: null,
  promptHistory: [],
  ...captureSnapshot(),

  setMode: (mode) => set({ mode }),
  setStepByStep: (stepByStep) => {
    const pending = get().pendingStep;
    if (!stepByStep && pending) {
      pending.resolve();
      set({ stepByStep, pendingStep: null });
    } else {
      set({ stepByStep });
    }
  },
  setRequireApproval: (requireApproval) => set({ requireApproval }),
  setAutoCompact: (autoCompact) => set({ autoCompact }),
  updateByokConfig: (cfg) => {
    saveByokConfig(cfg);
    set({ byokConfig: cfg });
  },

  sendPrompt: async (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed || get().isRunning) return;

    // 发送前记录撤销检查点，确保 Undo 能完整回退消息、上下文、轨迹与工作区文件
    const messagesBefore = contextManager.getMessages();
    const eventsBefore = [...get().events];
    const filesBefore = fs.listFiles();
    const lastCompactDiffBefore = contextManager.getLastCompactDiff();
    const mockProgressBefore = mockProvider.getProgress();
    const prevMsgCount = messagesBefore.length;
    let recordedCheckpoint = false;

    set((state) => {
      const nextHistory =
        state.promptHistory[state.promptHistory.length - 1] === trimmed
          ? state.promptHistory
          : [...state.promptHistory, trimmed].slice(-30);
      return { isRunning: true, promptHistory: nextHistory };
    });

    const provider = get().mode === 'byok' ? new ByokProvider(get().byokConfig) : mockProvider;

    await agentLoop.run(
      trimmed,
      provider,
      {
        onEvent: (evt) => {
          set((state) => ({
            events: [...state.events, evt],
            mcpLogs: mcpClient.getLogs(),
          }));
        },
        onContextChange: () => {
          if (!recordedCheckpoint) {
            const currentMsgs = contextManager.getMessages();
            const addedUser = currentMsgs[prevMsgCount];
            if (addedUser && addedUser.role === 'user' && !addedUser.isSummary) {
              checkpoints.push({
                userMessageId: addedUser.id,
                prompt: trimmed,
                messagesBefore,
                eventsBefore,
                filesBefore,
                lastCompactDiffBefore,
                mockProgressBefore,
              });
              recordedCheckpoint = true;
            }
          }
          set({ ...captureSnapshot() });
        },
        onCompact: (diff) => {
          set({ lastCompactDiff: diff });
        },
        requestApproval: (call) =>
          new Promise<boolean>((resolve) => {
            set({ pendingApproval: { call, resolve } });
          }),
        waitForNextStep: async (label) => {
          if (!get().stepByStep) return;
          await new Promise<void>((resolve) => {
            set({ pendingStep: { label, resolve } });
          });
        },
      },
      {
        maxSteps: 8,
        autoCompact: get().autoCompact,
        requireApproval: get().requireApproval,
      },
    );

    set({ isRunning: false, pendingApproval: null, pendingStep: null, ...captureSnapshot() });
  },

  undoUserMessage: (messageId: string) => {
    if (get().isRunning) return null;

    const currentMsgs = contextManager.getMessages();
    const msgIdx = currentMsgs.findIndex(
      (m) => m.id === messageId && m.role === 'user' && !m.isSummary,
    );
    if (msgIdx === -1) return null;

    const targetMsg = currentMsgs[msgIdx];
    if (!targetMsg) return null;
    const cpIdx = checkpoints.findIndex((c) => c.userMessageId === messageId);

    if (cpIdx !== -1) {
      const cp = checkpoints[cpIdx];
      if (!cp) return null;
      checkpoints.splice(cpIdx);
      contextManager.restoreMessages(cp.messagesBefore, cp.lastCompactDiffBefore);
      fs.restoreFiles(cp.filesBefore);
      mockProvider.restoreProgress(cp.mockProgressBefore);
      if (cp.messagesBefore.length === 0) {
        skills.reset();
        mcpClient.reset();
      }
      set({
        events: cp.eventsBefore,
        pendingApproval: null,
        pendingStep: null,
        ...captureSnapshot(),
      });
      return cp.prompt;
    }

    // 兜底：若未命中检查点，截断该消息及其后的上下文与历史
    const kept = currentMsgs.slice(0, msgIdx);
    contextManager.restoreMessages(
      kept,
      kept.length === 0 ? null : contextManager.getLastCompactDiff(),
    );
    if (kept.length === 0) {
      fs.reset();
      skills.reset();
      mcpClient.reset();
      mockProvider.reset();
      checkpoints.length = 0;
    }
    set({
      events: kept.length === 0 ? [] : get().events,
      pendingApproval: null,
      pendingStep: null,
      ...captureSnapshot(),
    });
    return targetMsg.content;
  },

  resolveApproval: (approved) => {
    const pending = get().pendingApproval;
    if (pending) {
      pending.resolve(approved);
      set({ pendingApproval: null });
    }
  },

  advanceStep: () => {
    const pending = get().pendingStep;
    if (pending) {
      pending.resolve();
      set({ pendingStep: null });
    }
  },

  triggerManualCompact: async () => {
    const diff = await contextManager.compact(
      fs,
      skills.buildIndexPrompt(),
      agentLoop.getAllTools(),
    );
    if (!diff) return;
    set((state) => ({
      events: [
        ...state.events,
        {
          id: `evt_compact_${Date.now()}`,
          step: state.events.length ? (state.events[state.events.length - 1]?.step ?? 1) : 1,
          type: 'context_compacted',
          timestamp: Date.now(),
          title: '手动触发 /compact 上下文压缩',
          detail: `Token 从 ${diff.beforeTokens} 降至 ${diff.afterTokens}（节省 ${diff.savedTokens} Tokens，清理 ${diff.removedMessageCount} 条旧消息）`,
          payload: diff,
        },
      ],
      ...captureSnapshot(),
    }));
  },

  resetAll: () => {
    const pendingStep = get().pendingStep;
    const pendingApproval = get().pendingApproval;
    if (pendingApproval) pendingApproval.resolve(false);
    if (pendingStep) pendingStep.resolve();

    fs.reset();
    skills.reset();
    mcpClient.reset();
    contextManager.reset();
    mockProvider.reset();
    checkpoints.length = 0;
    set({
      isRunning: false,
      events: [],
      pendingApproval: null,
      pendingStep: null,
      ...captureSnapshot(),
    });
  },

  getSkillRawBody: (name: string) => skills.getDocument(name)?.body ?? '',
}));
