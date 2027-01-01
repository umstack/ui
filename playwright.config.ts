import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/warm-up.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // One worker per vCPU. See docs/decisions/2026-12-25-ci-browser-test-speed.md.
  workers: process.env.CI ? '100%' : undefined,
  // The github reporter lists flaky tests on the run page; a retry that passes keeps the job green.
  reporter: process.env.CI ? [['github'], ['html']] : 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // The headless shell ends the page when it asks for on-device speech recognition, which the shell does not have.
        launchOptions: { args: ['--disable-features=OnDeviceWebSpeech,OnDeviceWebSpeechAvailable'] },
      },
    },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
})
