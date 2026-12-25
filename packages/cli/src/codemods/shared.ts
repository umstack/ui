import type { File, ImportDeclaration, ImportSpecifier, JSXAttribute, JSXElement, JSXOpeningElement } from '@babel/types'
import { cliCatalog } from '../catalog'
import type { Edit } from '../edits'
import type { ManualChange, MigrationResult } from '../migrations/index'
import { isRedeclared, located, parseSource, walk } from '../syntax'

export interface CodemodSpec {
  sourceHint: RegExp
  sourcePattern: RegExp
  sourceLabel: string
  componentRenames: Record<string, string>
  unsupportedNotes: Record<string, string>
  componentNotes?: Record<string, string>
  transformElement?: (
    element: JSXElement,
    umstackName: string,
    source: string,
    edits: Edit[],
    manual: ManualChange[],
  ) => void
}

export function availableExportsForAdapter(adapter: string): Set<string> {
  const list = cliCatalog.adapters[adapter] ?? cliCatalog.components
  const hooks = cliCatalog.hooks[adapter] ?? []
  return new Set([...list, ...hooks])
}

export function findAttr(opening: JSXOpeningElement, name: string): JSXAttribute | undefined {
  return opening.attributes.find(
    (attr): attr is JSXAttribute => attr.type === 'JSXAttribute' && attr.name.type === 'JSXIdentifier' && attr.name.name === name,
  )
}

export function isZeroArgFunction(attr: JSXAttribute): boolean {
  if (attr.value?.type !== 'JSXExpressionContainer') return false
  const expr = attr.value.expression
  return (expr.type === 'ArrowFunctionExpression' || expr.type === 'FunctionExpression') && expr.params.length === 0
}

export function renameAttr(
  opening: JSXOpeningElement,
  from: string,
  to: string,
  edits: Edit[],
  manual: ManualChange[],
): void {
  const attr = findAttr(opening, from)
  if (!attr) return
  if (findAttr(opening, to)) {
    manual.push({
      offset: located(attr.name).start,
      message: `Both \`${from}\` and \`${to}\` are set; remove \`${from}\` manually.`,
    })
    return
  }
  const { start, end } = located(attr.name)
  edits.push({ start, end, text: to })
}

export function replaceBooleanTrueAttr(
  opening: JSXOpeningElement,
  from: string,
  replacement: string,
  targetPropName: string,
  manualMessage: string,
  edits: Edit[],
  manual: ManualChange[],
): void {
  const attr = findAttr(opening, from)
  if (!attr) return
  if (findAttr(opening, targetPropName)) {
    manual.push({
      offset: located(attr).start,
      message: `Both \`${from}\` and \`${targetPropName}\` are set; remove \`${from}\` manually.`,
    })
    return
  }
  const isBareTrue = attr.value == null
  const isLiteralTrue = attr.value?.type === 'JSXExpressionContainer'
    && attr.value.expression.type === 'BooleanLiteral'
    && attr.value.expression.value === true
  if (isBareTrue || isLiteralTrue) {
    const { start, end } = located(attr)
    edits.push({ start, end, text: replacement })
  } else {
    manual.push({ offset: located(attr).start, message: manualMessage })
  }
}

export function runLibraryCodemod(
  path: string,
  source: string,
  adapter: string,
  spec: CodemodSpec,
): MigrationResult {
  const result: MigrationResult = { edits: [], manual: [] }
  if (!spec.sourceHint.test(source)) return result

  const parsed = parseSource(path, source)
  if (!parsed.ok) {
    result.manual.push(parsed)
    return result
  }

  const { file } = parsed
  const targetPackage = `@umstack/${adapter}`
  const available = availableExportsForAdapter(adapter)
  const importedNames = collectAllImportedLocals(file)

  const migratedTags = new Map<string, { umstackName: string; renameTagTo?: string }>()
  const handledImports: ImportDeclaration[] = []

  for (const statement of file.program.body) {
    if (statement.type !== 'ImportDeclaration') continue
    if (!spec.sourcePattern.test(statement.source.value)) continue
    handledImports.push(statement)

    const isTypeImport = statement.importKind === 'type'
    const mappedSpecifiers: string[] = []
    const keptSpecifiers: string[] = []
    const hasNonNamed = statement.specifiers.some(s => s.type !== 'ImportSpecifier')

    if (hasNonNamed) {
      result.manual.push({
        offset: located(statement).start,
        message: `Default or namespace import from \`${statement.source.value}\` could not be rewritten automatically; switch to named imports from \`${targetPackage}\`.`,
      })
      continue
    }

    for (const specifier of statement.specifiers) {
      if (specifier.type !== 'ImportSpecifier') continue
      const imported = specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value
      const local = specifier.local.name
      const isTypeSpec = isTypeImport || specifier.importKind === 'type'
      const typePrefix = !isTypeImport && isTypeSpec ? 'type ' : ''

      const mapped = spec.componentRenames[imported] ?? (available.has(imported) ? imported : undefined)
      if (!mapped || !available.has(mapped)) {
        keptSpecifiers.push(formatSpecifier(specifier, typePrefix))
        const note = spec.unsupportedNotes[imported]
          ?? `\`${imported}\` from \`${statement.source.value}\` has no automatic 1:1 equivalent in \`${targetPackage}\`; migrate it manually.`
        result.manual.push({ offset: located(specifier).start, message: note })
        continue
      }

      if (spec.componentNotes?.[imported]) {
        result.manual.push({ offset: located(specifier).start, message: spec.componentNotes[imported]! })
      }

      if (isTypeSpec) {
        mappedSpecifiers.push(mapped === local ? `${typePrefix}${mapped}` : `${typePrefix}${mapped} as ${local}`)
        continue
      }

      const canRenameTag = mapped !== imported
        && local === imported
        && !isRedeclared(file, local)
        && !isRedeclared(file, mapped)
        && !importedNames.has(mapped)

      if (canRenameTag) {
        mappedSpecifiers.push(mapped)
        migratedTags.set(local, { umstackName: mapped, renameTagTo: mapped })
      } else {
        mappedSpecifiers.push(mapped === local ? mapped : `${mapped} as ${local}`)
        if (!isRedeclared(file, local)) {
          migratedTags.set(local, { umstackName: mapped })
        }
      }
    }

    if (mappedSpecifiers.length === 0) continue

    const raw = source.slice(located(statement).start, located(statement).end)
    const quote = raw.includes('"') && !raw.includes("'") ? '"' : "'"
    const semi = raw.endsWith(';') ? ';' : ''
    const kindPrefix = isTypeImport ? 'import type' : 'import'
    const lines = [`${kindPrefix} { ${mappedSpecifiers.join(', ')} } from ${quote}${targetPackage}${quote}${semi}`]
    if (keptSpecifiers.length > 0) {
      lines.push(`${kindPrefix} { ${keptSpecifiers.join(', ')} } from ${quote}${statement.source.value}${quote}${semi}`)
    }
    result.edits.push({
      start: located(statement).start,
      end: located(statement).end,
      text: lines.join('\n'),
    })
  }

  if (handledImports.length === 0 || migratedTags.size === 0) return result

  walk(file, node => {
    if (node.type !== 'JSXElement') return
    const opening = node.openingElement
    if (opening.name.type !== 'JSXIdentifier') return
    const binding = migratedTags.get(opening.name.name)
    if (!binding) return

    if (binding.renameTagTo) {
      const openName = located(opening.name)
      result.edits.push({ start: openName.start, end: openName.end, text: binding.renameTagTo })
      if (node.closingElement && node.closingElement.name.type === 'JSXIdentifier') {
        const closeName = located(node.closingElement.name)
        result.edits.push({ start: closeName.start, end: closeName.end, text: binding.renameTagTo })
      }
    }

    spec.transformElement?.(node, binding.umstackName, source, result.edits, result.manual)
  })

  return result
}

function collectAllImportedLocals(file: File): Set<string> {
  const locals = new Set<string>()
  for (const statement of file.program.body) {
    if (statement.type !== 'ImportDeclaration') continue
    for (const specifier of statement.specifiers) locals.add(specifier.local.name)
  }
  return locals
}

function formatSpecifier(specifier: ImportSpecifier, typePrefix: string): string {
  const imported = specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value
  const local = specifier.local.name
  return imported === local ? `${typePrefix}${imported}` : `${typePrefix}${imported} as ${local}`
}
