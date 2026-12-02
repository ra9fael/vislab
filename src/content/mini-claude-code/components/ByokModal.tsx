import React, { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import type { ByokConfig } from '../core/types';
import { useAgentStore } from '../store/useAgentStore';

interface ByokModalProps {
  open: boolean;
  onClose: () => void;
}

const PRESETS: Record<ByokConfig['provider'], { baseUrl: string; model: string }> = {
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  gemini: { baseUrl: 'https://generativelanguage.googleapis.com', model: 'gemini-2.0-flash' },
  anthropic: { baseUrl: 'https://api.anthropic.com', model: 'claude-3-5-sonnet-latest' },
};

export const ByokModal: React.FC<ByokModalProps> = ({ open, onClose }) => {
  const { byokConfig, updateByokConfig, setMode } = useAgentStore();
  const [draft, setDraft] = useState<ByokConfig>(byokConfig);

  if (!open) return null;

  const handleProviderChange = (provider: ByokConfig['provider']) => {
    setDraft({
      ...draft,
      provider,
      baseUrl: PRESETS[provider].baseUrl,
      model: PRESETS[provider].model,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateByokConfig(draft);
    if (draft.apiKey.trim()) {
      setMode('byok');
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-100 font-semibold text-sm">
            <KeyRound className="w-4 h-4 text-emerald-400" />
            BYOK 真机 API 配置
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 leading-relaxed">
            你的 API Key 仅保存在当前浏览器 <code className="font-mono">localStorage</code>{' '}
            中，由浏览器直接请求对应模型接口，不经过任何第三方后端。
          </div>

          <div>
            <label className="block text-slate-300 mb-1.5 font-medium">模型服务商</label>
            <div className="grid grid-cols-3 gap-2">
              {(['openai', 'gemini', 'anthropic'] as const).map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => handleProviderChange(p)}
                  className={`py-2 rounded-lg border capitalize transition ${
                    draft.provider === p
                      ? 'bg-indigo-600/30 border-indigo-400 text-indigo-200 font-medium'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p === 'openai' ? 'OpenAI 兼容' : p}
                </button>
              ))}
            </div>
          </div>

          {draft.provider === 'openai' && (
            <div>
              <label className="block text-slate-300 mb-1">
                Base URL（支持 DeepSeek / OpenRouter 等兼容接口）
              </label>
              <input
                type="text"
                value={draft.baseUrl}
                onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 font-mono focus:outline-none focus:border-indigo-400"
              />
            </div>
          )}

          <div>
            <label className="block text-slate-300 mb-1">模型名称 (Model)</label>
            <input
              type="text"
              value={draft.model}
              onChange={(e) => setDraft({ ...draft, model: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 font-mono focus:outline-none focus:border-indigo-400"
            />
          </div>

          <div>
            <label className="block text-slate-300 mb-1">API Key</label>
            <input
              type="password"
              placeholder="sk-... / AIza... / sk-ant-..."
              value={draft.apiKey}
              onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 font-mono focus:outline-none focus:border-indigo-400"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
            >
              保存并启用 BYOK
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
