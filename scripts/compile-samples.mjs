import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = fileURLToPath(new URL('../', import.meta.url))
const bin = (workspace, name) => join(repoRoot, workspace, 'node_modules/.bin', name)

const options = {
  target: 'ES2022',
  lib: ['ES2022', 'DOM', 'DOM.Iterable'],
  module: 'ESNext',
  moduleResolution: 'bundler',
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  types: [],
}
const jsx = (jsxImportSource, mode = 'react-jsx') => ({ jsx: mode, jsxImportSource })

/** Each adapter's own compiler reads the examples as an application would: from the built packages. */
const compilers = {
  react: { extension: 'tsx', command: () => [bin('playground', 'tsc'), '-p', '.'], options: jsx('react') },
  remix: { extension: 'tsx', command: () => [bin('playground', 'tsc'), '-p', '.'], options: jsx('@remix-run/component') },
  solid: { extension: 'tsx', command: () => [bin('playground', 'tsc'), '-p', '.'], options: jsx('@solidjs/web', 'preserve') },
  vue: { extension: 'vue', command: () => [bin('packages/vue', 'vue-tsc'), '-p', '.'], options: {}, top: { vueCompilerOptions: { strictTemplates: false } } },
  svelte: { extension: 'svelte', command: directory => [bin('playground', 'svelte-check'), '--workspace', directory, '--tsconfig', join(directory, 'tsconfig.json'), '--output', 'machine', '--fail-on-warnings'], options: { verbatimModuleSyntax: true } },
  web: { extension: 'ts', command: () => [bin('playground', 'tsc'), '-p', '.'], options: {} },
  angular: {
    extension: 'ts',
    command: () => [bin('packages/angular', 'ngc'), '-p', '.'],
    options: { experimentalDecorators: true },
    top: { angularCompilerOptions: { strictTemplates: true, extendedDiagnostics: { defaultCategory: 'error' } } },
  },
}

/** Frameworks whose samples in guides and evals are code for a compiler. Samples of Web Components are HTML pages. */
export const compiledFrameworks = Object.keys(compilers).filter(framework => framework !== 'web')

function run([command, ...args], cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''
    for (const stream of [child.stdout, child.stderr]) stream.setEncoding('utf8').on('data', chunk => { output += chunk })
    child.on('error', reject)
    child.on('close', code => resolve({ code, output }))
  })
}

/**
 * Compile examples of one framework together, each as its own file of an application.
 * Returns the compiler output with the example names, or an empty string.
 */
export async function compileExamples(framework, examples) {
  const compiler = compilers[framework]
  const directory = await realpath(await mkdtemp(join(tmpdir(), `umstack-examples-${framework}-`)))
  try {
    await symlink(join(repoRoot, 'playground/node_modules'), join(directory, 'node_modules'), 'dir')
    await mkdir(join(directory, 'src'))
    const names = new Map()
    await Promise.all(examples.map(({ name, code }, index) => {
      const file = `Example${index}.${compiler.extension}`
      names.set(basename(file), name)
      return writeFile(join(directory, 'src', file), code)
    }))
    await writeFile(join(directory, 'package.json'), '{ "private": true, "type": "module" }')
    await writeFile(join(directory, 'src/env.d.ts'), "declare module '*.css'\ndeclare module '@umstack/core/css'\ndeclare module '@umstack/core/css/*'\n")
    // The application's own decoder from docs/components/media-fields.md, which the scanner examples import.
    await writeFile(join(directory, 'src/read-codes.ts'), "import type { BarcodeDetectorFn } from '@umstack/core'\nexport const readCodes: BarcodeDetectorFn = async () => []\n")
    await writeFile(join(directory, 'tsconfig.json'), JSON.stringify({
      compilerOptions: { ...options, ...compiler.options },
      ...compiler.top,
      include: ['src'],
    }))
    const { code, output } = await run(compiler.command(directory), directory)
    if (code === 0) return ''
    return (output.trim() || `The ${framework} compiler failed with exit code ${code}.`)
      .replace(/(?:[^\s"]*\/)?(Example\d+\.\w+)/g, (file, name) => names.get(name) ?? file)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

/** The JavaScript that the Angular compiler makes of one file, with its decorators and signal inputs resolved. */
export async function compileAngular(code) {
  const directory = await realpath(await mkdtemp(join(tmpdir(), 'umstack-angular-')))
  try {
    await symlink(join(repoRoot, 'packages/angular/node_modules'), join(directory, 'node_modules'), 'dir')
    await writeFile(join(directory, 'component.ts'), code)
    await writeFile(join(directory, 'package.json'), '{ "private": true, "type": "module" }')
    await writeFile(join(directory, 'tsconfig.json'), JSON.stringify({
      compilerOptions: { ...options, ...compilers.angular.options, noEmit: false, outDir: 'out', rootDir: '.' },
      ...compilers.angular.top,
      files: ['component.ts'],
    }))
    const { code: exitCode, output } = await run(compilers.angular.command(directory), directory)
    if (exitCode !== 0) throw new Error(output.trim())
    return await readFile(join(directory, 'out/component.js'), 'utf8')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

/** Fenced code blocks of a Markdown file, each with the nearest `##` heading above it. */
export async function codeBlocks(path, languages) {
  const text = await readFile(path, 'utf8')
  return [...text.matchAll(/^```(\w+)\n([\s\S]*?)^```/gm)]
    .filter(([, language]) => languages.includes(language))
    .map(match => {
      const before = text.slice(0, match.index)
      return { code: match[2], line: before.split('\n').length, heading: before.match(/^## .*$/gm)?.at(-1)?.slice(3) }
    })
}
