import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { resolve } from 'node:path'
import type { Page } from '@playwright/test'
import { knownPageProblems } from '../playground/tests/support/known-page-problems.mjs'

/** A module as a plain script, so that the browser runs the same checks as the playground tests. */
function readScript(path: string): string {
  return stripTypeScriptTypes(readFileSync(resolve(import.meta.dirname, '..', path), 'utf8'))
    .replace(/^import .*$/gm, '')
    .replace(/^export /gm, '')
}

const audit = `${readScript('packages/core/src/a11y.ts')}\n${readScript('playground/src/accessibility-audit.ts')}`

/** Problems with headings and page regions of the whole page. */
export function auditPageStructure(page: Page): Promise<string[]> {
  return page.evaluate(`(() => { ${audit}
    return auditHeadingsAndRegions(document).issues.map(issue => issue.detail) })()`)
}

/** Controls in the preview whose spoken name does not contain their visible text. */
export function auditSpokenNames(page: Page): Promise<string[]> {
  return page.evaluate(`(() => { ${audit}
    return auditLabelInName(document.querySelector('.preview__mount')).violations
      .map(item => '“' + item.visibleText + '” is spoken as “' + item.accessibleName + '”') })()`)
}

/** Pages with a problem that is already on the list of the playground tests, which also keep that list short. */
export function hasKnownPageProblem(slug: string): boolean {
  return Object.entries(knownPageProblems).some(([known, { languages }]) => known === slug && languages.includes('en'))
}
