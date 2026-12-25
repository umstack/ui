import { basename, resolve } from 'node:path'
import { defineConfig } from 'vite'
import manifest from './package.json' with { type: 'json' }

const entries = Object.fromEntries(Object.values(manifest.exports).flatMap(target => typeof target === 'string' ? [] : [[
  basename(target.import, '.js'),
  resolve(import.meta.dirname, '.angular-build', `${basename(target.types, '.d.ts')}.js`),
]]))

export default defineConfig({
  build: {
    lib: {
      entry: entries,
      formats: ['es'],
    },
    rolldownOptions: {
      external: [
        '@angular/core',
        '@angular/common',
        '@angular/compiler',
        /^@umstack\//,
      ],
      output: {
        preserveModules: false,
      },
    },
  },
})
