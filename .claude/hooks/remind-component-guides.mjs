import { normalizePath, readHookInput } from './read-input.mjs'

const HOOK = 'remind-component-guides'
const payload = readHookInput(HOOK)
if (!payload) process.exit(0)

const filePath = payload.tool_input?.file_path
if (typeof filePath !== 'string' || !filePath.trim()) process.exit(0)

const normalized = normalizePath(filePath)
let reminder = null

if (/(^|\/)scripts\/component-examples\//.test(normalized)) {
  reminder =
    'Edited scripts/component-examples/. Run `pnpm docs:components` to regenerate docs/components/<slug>/AGENTS.md, then verify with `pnpm docs:components --check` and `node --test scripts/tests/component-guides.test.mjs`.'
} else if (/(^|\/)packages\/(?:web|remix|react|vue|svelte|solid|angular)\/src\/index\.ts$/.test(normalized)) {
  reminder =
    'Edited an adapter barrel (src/index.ts). If public component exports changed, update scripts/component-examples/, run `pnpm docs:components`, and verify with `pnpm docs:components --check`, `pnpm build`, and `pnpm --filter @umstack/mcp test`.'
} else if (/(^|\/)packages\/(?:web|remix|react|vue|svelte|solid|angular)\/package\.json$/.test(normalized)) {
  reminder =
    'Edited an adapter package.json. If exports or peerDependencies changed, run `pnpm build` (checks scripts/check-package-exports.mjs), `pnpm peers check`, and `pnpm --filter @umstack/mcp test`.'
}

if (reminder) {
  process.stdout.write(`${JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      additionalContext: reminder,
    },
  })}\n`)
}

process.exit(0)
