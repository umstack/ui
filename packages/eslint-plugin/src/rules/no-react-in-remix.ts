import type { Rule } from 'eslint'
import type { ExportAllDeclaration, ExportNamedDeclaration, ImportDeclaration } from 'estree'

const remixSource = /^(?:@umstack\/remix|@remix-run\/component)(?:\/|$)/
const reactSource = /^(?:react|react-dom|@umstack\/react)(?:\/|$)/

type SourceDeclaration = ImportDeclaration | ExportNamedDeclaration | ExportAllDeclaration

export const noReactInRemix: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow React imports in files that use the Remix 3 component runtime', recommended: true },
    schema: [],
    messages: {
      react:
        '`{{source}}` does not work here. This file uses Remix 3, which is not React: hooks and React components fail at run time. Use `@remix-run/component` and `@umstack/remix`.',
    },
  },
  create(context) {
    const reactDeclarations: { node: SourceDeclaration; source: string }[] = []
    let usesRemix = false

    function visit(node: SourceDeclaration) {
      const source = node.source?.value
      if (typeof source !== 'string') return
      if (remixSource.test(source)) usesRemix = true
      else if (reactSource.test(source)) reactDeclarations.push({ node, source })
    }

    return {
      ImportDeclaration: visit,
      ExportNamedDeclaration: visit,
      ExportAllDeclaration: visit,
      'Program:exit'() {
        if (!usesRemix) return
        for (const { node, source } of reactDeclarations) {
          context.report({ node, messageId: 'react', data: { source } })
        }
      },
    }
  },
}
