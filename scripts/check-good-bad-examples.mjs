import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { fileURLToPath } from 'node:url'

function loadTsModule(relativePath) {
  const fullUrl = new URL(relativePath, import.meta.url)
  const source = readFileSync(fullUrl, 'utf8')
  return `data:text/javascript,${encodeURIComponent(stripTypeScriptTypes(source))}`
}

export async function checkGoodBadExamples() {
  const { registry } = await import(loadTsModule('../playground/src/registry.ts'))
  const { findMissingGoodBadExamples } = await import(loadTsModule('../playground/src/good-bad-examples.ts'))
  const missing = findMissingGoodBadExamples(registry)
  return { total: registry.length, missing }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { total, missing } = await checkGoodBadExamples()
  if (missing.length > 0) {
    console.error(`Good/bad examples check failed (${missing.length} of ${total} components missing or incomplete):`)
    for (const item of missing) {
      console.error(`  - ${item.slug} (${item.name}): ${item.issues.join(', ')}`)
    }
    process.exit(1)
  }
  console.log(`Good/bad examples check passed: all ${total} registry components have good and bad examples (EN + UK).`)
}
