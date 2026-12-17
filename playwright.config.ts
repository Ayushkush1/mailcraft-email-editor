import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests: one test per flow the brief asks to demo, plus an accessibility scan.
 * Runs against the production build (`vite preview`), so it tests what gets deployed.
 *
 * First run on a new machine: `npx playwright install chromium`.
 * CHROME_PATH lets CI or a sandbox use an already-installed Chrome instead.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 1536, height: 900 },
    trace: 'retain-on-failure',
    ...(process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {}),
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1536, height: 900 } } }],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
