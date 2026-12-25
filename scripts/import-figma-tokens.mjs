import { readFile, writeFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Node reads the TypeScript source, so this works before a build. The source imports `./color.js`.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const fromCore = context.parentURL?.includes('/packages/core/src/') && specifier.startsWith('./')
    return nextResolve(fromCore ? specifier.replace(/\.js$/, '.ts') : specifier, context)
  },
})
const { previewFigmaTokenImport } = await import('../packages/core/src/figma-import.ts')

const root = fileURLToPath(new URL('../', import.meta.url))
const args = process.argv.slice(2)

function option(flag) {
  const index = args.indexOf(flag)
  if (index < 0) return
  const value = args[index + 1]
  if (value === undefined || value.startsWith('--')) {
    console.error(`${flag} needs a file.`)
    process.exit(1)
  }
  return value
}

const lightPath = option('--light')
const darkPath = option('--dark')
const themePath = resolve(root, option('--theme') ?? 'packages/core/src/css/theme.css')
const write = args.includes('--write')
const jsonOutput = args.includes('--json')

if (!lightPath && !darkPath) {
  console.error('Usage: node scripts/import-figma-tokens.mjs [--light <path>] [--dark <path>] [--write] [--json]')
  process.exit(1)
}

async function readJson(filePath, label) {
  const text = await readFile(resolve(process.cwd(), filePath), 'utf8')
  try {
    return JSON.parse(text)
  } catch (error) {
    throw new Error(`Invalid JSON in ${label} (${filePath}): ${error.message}`, { cause: error })
  }
}

const currentCss = await readFile(themePath, 'utf8')
const files = {}
if (lightPath) files.light = await readJson(lightPath, '--light')
if (darkPath) files.dark = await readJson(darkPath, '--dark')

const preview = previewFigmaTokenImport(currentCss, files)
const wrote = write && preview.valid && preview.changes.length > 0
if (wrote) await writeFile(themePath, preview.updatedThemeCss)

if (jsonOutput) {
  console.log(JSON.stringify({
    valid: preview.valid,
    unchangedCount: preview.unchangedCount,
    changes: preview.changes,
    errors: preview.errors,
    warnings: preview.warnings,
    wrote,
  }, null, 2))
} else {
  console.log(`Figma import preview: ${preview.changes.length} changed, ${preview.unchangedCount} unchanged, ${preview.warnings.length} warnings, ${preview.errors.length} errors.`)
  for (const change of preview.changes) {
    console.log(`  [${change.scheme}] ${change.cssProperty}: ${change.previousValue} -> ${change.nextValue}`)
  }
  for (const warning of preview.warnings) {
    console.warn(`  WARN [${warning.scheme}] ${warning.token}: ${warning.message}`)
  }
  for (const error of preview.errors) {
    console.error(`  ERROR [${error.scheme}] ${error.token}: ${error.message}`)
  }
}

if (!preview.valid) process.exitCode = 1
else if (wrote && !jsonOutput) {
  console.log(`Updated ${themePath}. Run \`pnpm tokens:figma && pnpm tokens:native\` to keep exports in sync.`)
}
