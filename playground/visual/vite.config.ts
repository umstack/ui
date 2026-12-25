import { resolve } from 'node:path'
import { defineConfig } from 'vite'

/**
 * Builds the scene page for the screenshot suite (docs/visual-tests.md). It has no source aliases:
 * scenes use the built packages, so the images show what an application installs.
 */
export default defineConfig({
  root: import.meta.dirname,
  publicDir: resolve(import.meta.dirname, '../public'),
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Do not let the bundler rewrite the CSS under test.
    cssTarget: 'esnext',
    cssMinify: false,
    chunkSizeWarningLimit: 4096,
  },
})
