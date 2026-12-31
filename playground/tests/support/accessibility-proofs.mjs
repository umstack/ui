import { withComponentPage, withPreview } from './live-previews.mjs'
import { keyboardTablesToWrite } from './keyboard-tables-to-write.mjs'
import { findHandledKeys, keyboardProofs, proveKeyboard } from './keyboard-proofs.mjs'

const { registry } = await import('../../src/registry.ts')
const { componentKeyIds, getComponentKeyboardSpec } = await import('../../src/accessibility-keyboard.ts')
const { auditHeadingsAndRegions, auditLabelInName } = await import('../../src/accessibility-audit.ts')

const plain = id => id.split(':').at(-1)
const list = values => values.join(', ')

/** Compares the keyboard table of one component with its live preview, in both directions. */
export async function checkKeyboard(slug, spec = getComponentKeyboardSpec(slug)) {
  const documented = [...new Set(componentKeyIds(spec))]
  const problems = []
  let proven = new Set()
  if (keyboardProofs[slug]) {
    try {
      proven = await withPreview(slug, root => proveKeyboard(slug, root))
    } catch (error) {
      problems.push(`${slug}: ${error.message}`)
    }
  }
  const unproven = documented.filter(id => !proven.has(id))
  const undocumented = [...proven].filter(id => !documented.includes(id))
  if (unproven.length) problems.push(`${slug}: the table lists keys that no proof covers: ${list(unproven)}`)
  if (undocumented.length) problems.push(`${slug}: the component handles keys that are not in its table: ${list(undocumented)}`)

  // Typed letters cover every printable key. A handler that ignores modifiers is covered by its plain key.
  const known = new Set(documented.map(plain))
  const handled = await withPreview(slug, findHandledKeys)
  const hidden = [...handled].filter(label =>
    !known.has(label) && !known.has(label.split(' + ').at(-1)) && !(known.has('A–Z') && label.length === 1))
  if (hidden.length) problems.push(`${slug}: the preview handles keys that are not in its table: ${list(hidden)}`)
  return { proven: problems.length ? [] : documented.filter(id => proven.has(id)), problems }
}

/** Checks headings, page regions and spoken names on the component page around its live preview, in both languages. */
export async function checkStructure(slug) {
  const problems = []
  const passed = []
  for (const locale of ['en', 'uk']) {
    const found = await withComponentPage(slug, locale, main => [
      ...auditHeadingsAndRegions(document).issues.map(issue => issue.detail),
      ...auditLabelInName(main).violations.map(item => `“${item.visibleText}” is spoken as “${item.accessibleName}”`),
    ])
    if (found.length) problems.push(`${slug} (${locale}): ${[...new Set(found)].join(' ')}`)
    else passed.push(locale)
  }
  return { passed, problems }
}

export async function collectProofs() {
  const proofs = {}
  const problems = []
  for (const { slug } of registry) {
    if (keyboardTablesToWrite.has(slug)) continue
    const keyboard = await checkKeyboard(slug)
    const structure = await checkStructure(slug)
    proofs[slug] = { keyboard: keyboard.proven, structure: structure.passed }
    problems.push(...keyboard.problems, ...structure.problems)
  }
  return { proofs, problems }
}
