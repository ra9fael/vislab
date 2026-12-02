export interface PresenterConfig {
  /** 演讲者姓名（在本地 slides.config.local.json 中填写，不会进入 Git） */
  authorName?: string;
  /** 学号（在本地 slides.config.local.json 中填写，不会进入 Git） */
  studentId?: string;
  /** 课题组 / 单位 */
  affiliation: string;
  /** 页脚 Copyright 文案 */
  copyright: string;
  /** 致谢页副标题 */
  thanksSubtitle: string;
}

const DEFAULT_CONFIG: PresenterConfig = {
  authorName: '',
  studentId: '',
  affiliation: 'Beam Feedback Group, IMP, CAS',
  copyright: '© 2026 Fei R., Beam Feedback Group, IMP, CAS',
  thanksSubtitle: '感谢老师与各位同学的垂听，请批评指正！',
};

// 使用 eager glob 可选加载本地隐私配置文件：
// 若 slides.config.local.json 存在则覆盖默认值；若不存在（如刚克隆仓库时）也不会导致构建报错。
const localModules = import.meta.glob<{ default: Partial<PresenterConfig> }>(
  './slides.config.local.json',
  { eager: true },
);

const localOverride = localModules['./slides.config.local.json']?.default ?? {};

export const PRESENTER_CONFIG: PresenterConfig = {
  ...DEFAULT_CONFIG,
  ...localOverride,
};
