import type { SkillDocument, SkillMeta } from './types';

export function estimateTokens(text: string): number {
  if (!text) return 0;
  // 教学用近似估算：中文约 1.5 字符/token，英文约 4 字符/token
  let cjk = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) > 0x2e80) cjk++;
  }
  const ascii = text.length - cjk;
  return Math.max(1, Math.ceil(cjk / 1.4 + ascii / 3.8));
}

export function parseSkillMarkdown(raw: string): SkillDocument {
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  let name = 'unnamed-skill';
  let description = '';
  let body = normalized;

  if (fmMatch) {
    const frontmatter = fmMatch[1] ?? '';
    body = (fmMatch[2] ?? '').trim();
    for (const line of frontmatter.split('\n')) {
      const idx = line.indexOf(':');
      if (idx === -1) continue;
      const key = line.slice(0, idx).trim();
      const val = line.slice(idx + 1).trim();
      if (key === 'name') name = val;
      if (key === 'description') description = val;
    }
  }

  return {
    name,
    description,
    status: 'dormant',
    body,
    raw: normalized,
    bodyTokens: estimateTokens(body),
  };
}

export class SkillRegistry {
  private skills = new Map<string, SkillDocument>();

  constructor(rawMarkdownList: string[]) {
    for (const raw of rawMarkdownList) {
      const doc = parseSkillMarkdown(raw);
      this.skills.set(doc.name, doc);
    }
  }

  listMeta(): SkillMeta[] {
    return Array.from(this.skills.values()).map(({ name, description, status, bodyTokens }) => ({
      name,
      description,
      status,
      bodyTokens,
    }));
  }

  getDocument(name: string): SkillDocument | undefined {
    return this.skills.get(name);
  }

  /** 第一阶段：仅向 System Prompt 注入轻量级名称+简介索引，极省 Token */
  buildIndexPrompt(): string {
    const lines = [
      '## 可用 Skills（两阶段按需加载）',
      '以下仅列出 Skill 摘要，严禁猜测内部细节；当任务匹配某个 Skill 时，请调用 `load_skill` 读取完整指南：',
    ];
    for (const skill of this.skills.values()) {
      lines.push(`- **${skill.name}**: ${skill.description}`);
    }
    return lines.join('\n');
  }

  /** 第二阶段：模型按需触发 load_skill 时，才将完整正文注入上下文 */
  loadSkill(name: string): { ok: boolean; content: string; skill?: SkillDocument } {
    const doc = this.skills.get(name);
    if (!doc) {
      return {
        ok: false,
        content: `Error: 未找到名为 "${name}" 的 Skill。可用列表：${Array.from(this.skills.keys()).join(', ')}`,
      };
    }
    doc.status = 'active';
    return {
      ok: true,
      content: `[Skill 已激活: ${doc.name}]\n\n${doc.body}`,
      skill: doc,
    };
  }

  reset(): void {
    for (const doc of this.skills.values()) {
      doc.status = 'dormant';
    }
  }
}
