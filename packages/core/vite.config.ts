import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import dts from 'vite-plugin-dts'

export default defineConfig({
  plugins: [
    dts({ include: ['src'], exclude: ['src/**/__tests__/**'] }),
  ],
  build: {
    lib: {
      entry: {
        ripple: resolve(import.meta.dirname, 'src/ripple.ts'),
        'pagination': resolve(import.meta.dirname, 'src/pagination.ts'),
        i18n: resolve(import.meta.dirname, 'src/i18n/index.ts'),
        'locales/en': resolve(import.meta.dirname, 'src/locales/en.ts'),
        'locales/uk': resolve(import.meta.dirname, 'src/locales/uk.ts'),
        'locales/pl': resolve(import.meta.dirname, 'src/locales/pl.ts'),
        'locales/de': resolve(import.meta.dirname, 'src/locales/de.ts'),
        index: resolve(import.meta.dirname, 'src/index.ts'),
      },
      formats: ['es'],
    },
    cssCodeSplit: true,
    rolldownOptions: {
      external: [/^@internationalized\//],
      output: {
        preserveModules: false,
      },
    },
  },
})
