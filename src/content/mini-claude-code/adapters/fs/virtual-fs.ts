import type { FileEntry } from '../../core/types';
import type { WorkspaceToolsExecutor } from '../../core/agent-loop';

export class VirtualFS implements WorkspaceToolsExecutor {
  private files = new Map<string, FileEntry>();
  private initialFiles: Record<string, string>;

  constructor(initialFiles: Record<string, string>) {
    this.initialFiles = { ...initialFiles };
    this.reset();
  }

  reset(): void {
    this.files.clear();
    for (const [path, content] of Object.entries(this.initialFiles)) {
      this.files.set(path, { path, content: content.trimEnd(), modified: false });
    }
  }

  listFiles(): FileEntry[] {
    return Array.from(this.files.values()).map((f) => ({ ...f }));
  }

  restoreFiles(entries: FileEntry[]): void {
    this.files.clear();
    for (const entry of entries) {
      this.files.set(entry.path, { ...entry });
    }
  }

  readFile(path: string): string | undefined {
    return this.files.get(path)?.content;
  }

  editFile(path: string, oldStr: string, newStr: string): { ok: boolean; message: string } {
    const entry = this.files.get(path);
    if (!entry) {
      return { ok: false, message: `Error: 文件 "${path}" 不存在。` };
    }
    if (!entry.content.includes(oldStr)) {
      return {
        ok: false,
        message: `Error: 在 ${path} 中未找到待替换的代码片段，请先 read_file 确认精确内容。`,
      };
    }
    const previousContent = entry.content;
    const updated = entry.content.replace(oldStr, newStr);
    this.files.set(path, {
      path,
      content: updated,
      previousContent,
      modified: true,
    });
    return {
      ok: true,
      message: `OK: 已成功更新 ${path}（替换 1 处代码片段）。`,
    };
  }

  /**
   * 模拟 pytest 执行：动态检查 order.py 中的折扣计算逻辑是否已修复，
   * 确保在 BYOK 真实调用大模型时也能给出真实的测试反馈。
   */
  runTest(): { ok: boolean; output: string } {
    const code = this.files.get('order.py')?.content ?? '';
    const isFixed =
      /price\s*\*\s*\(\s*1(?:\.0)?\s*-\s*discount\s*\)/.test(code) ||
      /price\s*-\s*price\s*\*\s*discount/.test(code);

    if (isFixed) {
      return {
        ok: true,
        output: [
          '$ pytest -v test_order.py',
          'collected 2 items',
          '',
          'test_order.py::test_discount_20_percent PASSED  [ 50%]',
          'test_order.py::test_no_discount PASSED          [100%]',
          '',
          '================== 2 passed in 0.04s ==================',
        ].join('\n'),
      };
    }

    return {
      ok: false,
      output: [
        '$ pytest -v test_order.py',
        'collected 2 items',
        '',
        'test_order.py::test_discount_20_percent FAILED  [ 50%]',
        'test_order.py::test_no_discount FAILED          [100%]',
        '',
        '_______________________ test_discount_20_percent _______________________',
        '    def test_discount_20_percent():',
        '>       assert calc_final_price(100.0, 0.2) == 80.0',
        'E       AssertionError: assert 20.0 == 80.0',
        'E        +  where 20.0 = calc_final_price(100.0, 0.2)',
        '',
        'test_order.py:4: AssertionError',
        '================== 2 failed in 0.05s ==================',
      ].join('\n'),
    };
  }
}
