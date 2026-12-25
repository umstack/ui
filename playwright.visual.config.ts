import { defineConfig, devices } from '@playwright/test'

/**
 * Screenshot suite; see docs/visual-tests.md. Text and shadows are drawn differently on macOS and Linux, so
 * images are made and compared only in the pinned Linux container that scripts/visual-tests.mjs starts.
 */
if (!process.env.UMSTACK_VISUAL_CONTAINER) {
  throw new Error('Run the screenshot suite with `pnpm test:visual`; it needs the pinned Linux container.')
}

const themes = ['light', 'dark'] as const

export default defineConfig({
  testDir: './e2e/visual',
  testMatch: 'components.visual.ts',
  outputDir: './test-results/visual',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 4,
  // A missing baseline is a failure. Only `pnpm test:visual --update` writes images.
  updateSnapshots: 'none',
  reporter: [['list'], ['html', { outputFolder: './playwright-report/visual', open: 'never' }]],
  snapshotPathTemplate: '{testDir}/baselines/{projectName}/{arg}{ext}',
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      // The container always draws the same pixels, so even a slight color change must fail.
      threshold: 0.02,
      maxDiffPixels: 0,
    },
  },
  use: {
    // Not a real host: the spec answers its requests with the built files, so no port is used.
    baseURL: 'https://umstack.test',
    trace: 'off',
  },
  projects: themes.map(theme => ({
    name: theme,
    use: {
      ...devices['Desktop Chrome'],
      viewport: { width: 640, height: 480 },
      deviceScaleFactor: 1,
      colorScheme: theme,
      locale: 'en-US',
      timezoneId: 'UTC',
    },
  })),
})
