import { after, describe, it } from 'node:test'
import typescriptParser from '@typescript-eslint/parser'
import { RuleTester } from 'eslint'

RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only
;(RuleTester as typeof RuleTester & { afterAll: typeof after }).afterAll = after

/** Lints TSX, which is how most umstack applications are written. */
export const tester = new RuleTester({
  languageOptions: {
    parser: typescriptParser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
})

/** A component file that imports umstack parts from one adapter. */
export function file(framework: 'react' | 'remix' | 'solid', names: string, jsx: string, extra = ''): string {
  return `import { ${names} } from '@umstack/${framework}'\n${extra}\nexport const view = () => (${jsx})`
}
