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
        'search-text': resolve(import.meta.dirname, 'src/search-text.ts'),
        'ukrainian-sort': resolve(import.meta.dirname, 'src/ukrainian-sort.ts'),
        plural: resolve(import.meta.dirname, 'src/plural.ts'),
        'amount-in-words': resolve(import.meta.dirname, 'src/amount-in-words.ts'),
        transliterate: resolve(import.meta.dirname, 'src/transliterate.ts'),
        'pseudo-locale': resolve(import.meta.dirname, 'src/pseudo-locale.ts'),
        'time-zone-cities-uk': resolve(import.meta.dirname, 'src/time-zone-cities-uk.ts'),
        'natural-date': resolve(import.meta.dirname, 'src/natural-date.ts'),
        testing: resolve(import.meta.dirname, 'src/testing.ts'),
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
