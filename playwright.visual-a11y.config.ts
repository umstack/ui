import { defineConfig, devices } from '@playwright/test'

/**
 * Accessibility screenshot suite (items 653 & 654): forced-colors (high contrast) and
 * prefers-reduced-motion. Runs inside the pinned Linux arm64 container via `pnpm test:visual:a11y`.
 */
if (!process.env.UMSTACK_VISUAL_CONTAINER) {
  throw new Error('Run the accessibility screenshot suite with `pnpm test:visual:a11y`; it needs the pinned Linux container.')
}

export default defineConfig({
  testDir: './e2e/visual',
  testMatch: 'accessibility.visual.ts',
  outputDir: './test-results/visual-a11y',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 4,
  updateSnapshots: 'none',
  reporter: [['list'], ['html', { outputFolder: './playwright-report/visual-a11y', open: 'never' }]],
  snapshotPathTemplate: '{testDir}/baselines-a11y/{projectName}/{arg}{ext}',
  expect: {
    toHaveScreenshot: {
      caret: 'hide',
      scale: 'css',
      threshold: 0.02,
      maxDiffPixels: 0,
    },
  },
  use: {
    baseURL: 'https://umstack.test',
    trace: 'off',
  },
  projects: [
    {
      name: 'forced-colors',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 640, height: 480 },
        deviceScaleFactor: 1,
        colorScheme: 'dark',
        forcedColors: 'active',
        locale: 'en-US',
        timezoneId: 'UTC',
      },
    },
    {
      name: 'reduced-motion',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 640, height: 480 },
        deviceScaleFactor: 1,
        colorScheme: 'light',
        reducedMotion: 'reduce',
        locale: 'en-US',
        timezoneId: 'UTC',
      },
    },
  ],
})
