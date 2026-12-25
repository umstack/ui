import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderVsCodeSnippetsFile } from './vscode-snippets.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const check = process.argv.includes('--check')
const target = resolve(root, '.vscode/umstack.code-snippets')
const expected = renderVsCodeSnippetsFile()

if (check) {
  const actual = existsSync(target) ? readFileSync(target, 'utf8') : null
  if (actual !== expected) {
    console.error('Out of date: .vscode/umstack.code-snippets\nRun pnpm snippets:vscode.')
    process.exitCode = 1
  } else {
    console.log('VS Code snippets match the component exports and theme tokens.')
  }
} else {
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, expected)
  console.log('Wrote .vscode/umstack.code-snippets.')
}
