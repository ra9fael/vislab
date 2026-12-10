import { defineConfig, devices } from '@playwright/test';

/**
 * E2E 分三组：
 *   - subpath   ：把 dist/ 挂在 /vislab/ 下跑（模拟项目站点），任何路径错误都会 404
 *   - single    ：直接 file:// 打开 dist/single 里的单文件，断言零外部请求
 *   - (默认)    ：根路径下的功能冒烟
 *
 * webServer 用的是仓库自带脚本，不依赖 python / vite preview。
 */
const PORT = 4173;
const BASE = '/vislab';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : [['list']],
  use: {
    baseURL: `http://localhost:${PORT}${BASE}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'subpath',
      use: { ...devices['Desktop Chrome'] },
      testMatch: /(site|deck|argus|beam-loss|beam-loss-monitoring)\.spec\.ts/,
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 5'] },
      testMatch: /(site|deck|beam-loss|beam-loss-monitoring)\.spec\.ts/,
    },
    {
      name: 'single',
      use: { ...devices['Desktop Chrome'] },
      testMatch: /single\.spec\.ts/,
    },
  ],
  webServer: {
    command: `node scripts/serve-dist.mjs --port ${PORT} --base ${BASE}`,
    url: `http://localhost:${PORT}${BASE}/`,
    reuseExistingServer: !process.env.CI,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
