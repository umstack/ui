import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const playground = fileURLToPath(new URL('../..', import.meta.url))

/** Builds the page's own screen modules with the page's own Vite plugins, and imports them. Install a page first. */
export async function buildScreens() {
  // Development builds report wrong props, unknown elements and state mistakes in the console.
  process.env.NODE_ENV = 'development'
  const { build } = await import('vite')
  // Inside the package, so a `.js` file is a module.
  const outDir = mkdtempSync(join(playground, 'node_modules/.screens-'))
  process.on('exit', () => rmSync(outDir, { recursive: true, force: true }))
  await build({
    root: playground,
    configFile: join(playground, 'vite.config.ts'),
    mode: 'development',
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"development"' },
    build: {
      outDir,
      minify: false,
      reportCompressedSize: false,
      copyPublicDir: false,
      lib: { entry: join(playground, 'tests/fixtures/screens-entry.ts'), formats: ['es'], fileName: 'screens' },
    },
  })
  return import(pathToFileURL(join(outDir, 'screens.js')).href)
}
