import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const react = join(root, 'packages/react/node_modules/@types')

/**
 * Type-checks React files against the source of `@umstack/react`, so no build is needed.
 * Returns the messages of the compiler, which are empty when all is well.
 */
export function checkReactTypes(files) {
  const directory = mkdtempSync(join(tmpdir(), 'umstack-types-'))
  try {
    for (const [name, content] of Object.entries(files)) {
      mkdirSync(dirname(join(directory, name)), { recursive: true })
      writeFileSync(join(directory, name), content)
    }
    writeFileSync(join(directory, 'tsconfig.json'), JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'bundler',
        jsx: 'react-jsx',
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        noUncheckedSideEffectImports: false,
        types: [],
        paths: {
          '@umstack/react': [join(root, 'packages/react/src/index.ts')],
          '@umstack/core': [join(root, 'packages/core/src/index.ts')],
          '@umstack/core/*': [join(root, 'packages/core/src/*')],
          react: [join(react, 'react')],
          'react/*': [join(react, 'react/*')],
          'react-dom': [join(react, 'react-dom')],
        },
      },
      files: Object.keys(files),
    }))
    const { stdout, stderr, error } = spawnSync(join(root, 'packages/cli/node_modules/.bin/tsc'), ['-p', directory], { encoding: 'utf8' })
    if (error) throw error
    return `${stdout}${stderr}`.trim()
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}
