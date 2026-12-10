import { defineConfig, devices } from '@playwright/test'

const PORT = 5175
const baseURL = `http://localhost:${PORT}`

// Every path here is relative to this file, so all test output stays inside playwright/.
export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: './report', open: 'never' }],
    // Machine-readable results, used by scripts/summary.mjs for the GitHub run summary.
    ['json', { outputFile: './results.json' }],
    // JUnit XML, published as a check on pull requests by the CI workflow.
    ['junit', { outputFile: './junit.xml' }],
  ],
  use: {
    baseURL,
    trace: 'on-first-retry',
    // Every test gets a full-page screenshot at its end via the `test` fixture in helpers.ts.
    screenshot: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    cwd: '..',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
})
