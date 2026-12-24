import { normalizePath, readHookInput } from './read-input.mjs'

const HOOK = 'block-generated-edits'
const payload = readHookInput(HOOK)
if (!payload) process.exit(0)

const filePath = payload.tool_input?.file_path
if (typeof filePath !== 'string' || !filePath.trim()) process.exit(0)

const normalized = normalizePath(filePath)

const rules = [
  {
    pattern: /(^|\/)docs\/components\/[^/]+\/AGENTS\.md$/,
    message:
      'Blocked: docs/components/<slug>/AGENTS.md is generated. Edit the example in scripts/component-examples/ and run `pnpm docs:components` instead.',
  },
  {
    pattern: /(^|\/)dist(\/|$)/,
    message:
      'Blocked: dist/ is generated build output. Edit source files under src/ and rebuild with `pnpm build` (or `pnpm --filter <pkg> build`).',
  },
  {
    pattern: /(^|\/)\.svelte-(?:kit|check)(\/|$)/,
    message:
      'Blocked: .svelte-kit/ and .svelte-check/ are generated Svelte tool outputs. Edit source files under src/ instead.',
  },
  {
    pattern: /(^|\/)\.angular-build(\/|$)/,
    message:
      'Blocked: .angular-build/ is generated Angular build output. Edit source files under packages/angular/src/ instead.',
  },
]

for (const rule of rules) {
  if (rule.pattern.test(normalized)) {
    process.stderr.write(`${rule.message}\n`)
    process.exit(2)
  }
}

process.exit(0)
