import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import type { Rule } from '@oxlint/plugins'
import { RuleTester } from 'oxlint/plugins-dev'
import plugin from '../dist/index.js'

RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only

/** Checks as TSX, which is how most umstack applications are written. */
const tester = new RuleTester({ languageOptions: { sourceType: 'module', parserOptions: { lang: 'tsx' } } })

export function testRule(name: string, cases: RuleTester.TestCases): void {
  tester.run(name, plugin.rules[name] as Rule, cases)
}

/** A component file that imports umstack parts from one adapter. */
export function file(framework: 'react' | 'remix' | 'solid', names: string, jsx: string, extra = ''): string {
  return `import { ${names} } from '@umstack/${framework}'\n${extra}\nexport const view = () => (${jsx})`
}

interface Report {
  number_of_files: number
  diagnostics: { message: string; code?: string; filename: string; labels: { span: { line: number } }[] }[]
}

const oxlint = join(dirname(fileURLToPath(import.meta.resolve('oxlint'))), '../bin/oxlint')
const recommended = fileURLToPath(new URL('../recommended.json', import.meta.url))

const packages = fileURLToPath(new URL('../../', import.meta.url))
/** The compilers that an application with templates has. */
const compilers = [['vue', 'vue/node_modules/vue'], ['svelte', 'svelte/node_modules/svelte'], ['@angular/compiler', 'angular/node_modules/@angular/compiler']] as const

/** Runs the Oxlint command with only the recommended config on `files`, given as path and content. */
export async function runOxlint(files: { path: string; content: string }[], { hasCompilers = true } = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'umstack-oxlint-'))
  try {
    await writeFile(join(directory, '.oxlintrc.json'), JSON.stringify({ extends: [recommended], categories: { correctness: 'off' }, ignorePatterns: ['node_modules'] }))
    if (hasCompilers) {
      await mkdir(join(directory, 'node_modules/@angular'), { recursive: true })
      for (const [name, path] of compilers) await symlink(join(packages, path), join(directory, 'node_modules', name))
    }
    for (const { path, content } of files) {
      await mkdir(dirname(join(directory, path)), { recursive: true })
      await writeFile(join(directory, path), content)
    }
    // Oxlint exits with 1 when it has findings, so the report decides whether the run worked.
    const output = await new Promise<string>(resolve => {
      execFile(process.execPath, [oxlint, '--format=json', '.'], { cwd: directory, maxBuffer: 2 ** 26 }, (_, stdout, stderr) => resolve(stdout || stderr))
    })
    assert.match(output, /^\s*\{/, output)
    const report = JSON.parse(output) as Report
    assert.equal(report.number_of_files, files.filter(({ path }) => !path.endsWith('.html')).length)
    return report.diagnostics
  } finally {
    await rm(directory, { recursive: true })
  }
}
