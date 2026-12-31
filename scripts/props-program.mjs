import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve, sep } from 'node:path'

// The type list is only as good as the types it reads, so the TypeScript compiler
// resolves them. Loaded from the package that already depends on it.
const SCRIPT_SUFFIX = '.__script.ts'
const isSingleFileComponent = path => path.endsWith('.vue') || path.endsWith('.svelte')

export function loadCompilers(root) {
  const from = id => createRequire(resolve(root, 'packages', id, 'package.json'))
  return {
    ts: from('core')('typescript'),
    vue: from('vue')('vue/compiler-sfc'),
    svelte: from('svelte')('svelte/compiler'),
    libraries: new Map(),
  }
}

/** Parse a `.vue` file and fail on a syntax error. */
export function parseVueFile({ vue }, path) {
  const { descriptor, errors } = vue.parse(readFileSync(path, 'utf8'), { filename: path })
  if (errors.length > 0) throw new Error(`${path}: ${errors[0].message}`)
  return descriptor
}

function readScripts(compilers, path) {
  if (path.endsWith('.vue')) {
    const { script, scriptSetup } = parseVueFile(compilers, path)
    return [script?.content, scriptSetup?.content].filter(Boolean).join('\n')
  }
  const source = readFileSync(path, 'utf8')
  const ast = compilers.svelte.parse(source, { filename: path, modern: true })
  return [ast.module, ast.instance]
    .filter(Boolean)
    .map(({ content }) => source.slice(content.start, content.end))
    .join('\n')
}

/** Path of the TypeScript view of a component file: the file itself, or the script part of a `.vue`/`.svelte` file. */
export function scriptPath(path) {
  return isSingleFileComponent(path) ? `${path}${SCRIPT_SUFFIX}` : path
}

/** Create a type-checked program for one adapter. It reads core from source, so nothing has to be built first. */
export function createAdapterProgram(root, id, compilers, files) {
  const { ts } = compilers
  const configPath = resolve(root, 'packages', id, 'tsconfig.json')
  const { config, error } = ts.readConfigFile(configPath, ts.sys.readFile)
  if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, '\n'))
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, dirname(configPath), undefined, configPath)
  const core = resolve(root, 'packages/core/src')
  Object.assign(options, {
    noEmit: true,
    declaration: false,
    declarationDir: undefined,
    emitDeclarationOnly: false,
    rootDir: undefined,
    outDir: undefined,
    paths: { '@umstack/core': [`${core}/index.ts`], '@umstack/core/*': [`${core}/*`] },
  })

  const host = ts.createCompilerHost(options, true)
  const { fileExists, readFile, getSourceFile } = host
  const resolutions = ts.createModuleResolutionCache(root, path => path, options)
  const originalOf = path => path.endsWith(SCRIPT_SUFFIX) ? path.slice(0, -SCRIPT_SUFFIX.length) : undefined
  host.fileExists = path => fileExists(originalOf(path) ?? path)
  host.readFile = path => {
    const original = originalOf(path)
    return original ? readScripts(compilers, original) : readFile(path)
  }
  host.getSourceFile = (path, languageVersion, ...rest) => {
    const original = originalOf(path)
    if (original) return ts.createSourceFile(path, readScripts(compilers, original), languageVersion, true)
    if (!/\/typescript\/lib\/lib\.[^/]+\.d\.ts$/.test(path)) return getSourceFile(path, languageVersion, ...rest)
    // All adapters use the same DOM and ES types, so parse them once.
    const known = compilers.libraries.get(path) ?? getSourceFile(path, languageVersion, ...rest)
    compilers.libraries.set(path, known)
    return known
  }
  host.resolveModuleNameLiterals = (literals, containingFile, redirect, moduleOptions) => literals.map(({ text }) => {
    if (text.startsWith('.') && isSingleFileComponent(text)) {
      const path = scriptPath(resolve(dirname(containingFile), text))
      return host.fileExists(path)
        ? { resolvedModule: { resolvedFileName: path, extension: '.ts', isExternalLibraryImport: false } }
        : { resolvedModule: undefined }
    }
    return ts.resolveModuleName(text, containingFile, moduleOptions, host, resolutions, redirect)
  })

  const cssTypes = resolve(root, 'packages', id, 'src/css.d.ts')
  const program = ts.createProgram([cssTypes, ...files.map(scriptPath)], options, host)
  return { ts, program, checker: program.getTypeChecker(), coreRoot: core + sep }
}

/**
 * Fail when a file imports or names a type the compiler cannot find: it becomes `any` and its props are lost without a sign.
 * Looks only at imports and type names, because full diagnostics of every component take many times longer.
 */
export function assertResolved({ ts, program, checker }, path) {
  const file = program.getSourceFile(scriptPath(path))
  if (!file) throw new Error(`${path} is not part of the program.`)
  const exists = name => {
    let symbol = checker.getSymbolAtLocation(name)
    if (symbol && symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol)
    return Boolean(symbol?.declarations?.length)
  }
  const visit = node => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.importClause !== undefined && !checker.getSymbolAtLocation(node.moduleSpecifier)) {
      throw new Error(`${path}: Cannot find module ${node.moduleSpecifier.getText()}.`)
    }
    const name = ts.isTypeReferenceNode(node) ? node.typeName : ts.isExpressionWithTypeArguments(node) ? node.expression : undefined
    const isType = name && (ts.isIdentifier(name) || ts.isQualifiedName(name)) && name.getText() !== 'const' // `as const`
    if (isType && !exists(name)) {
      throw new Error(`${path}: Cannot find name "${name.getText()}".`)
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return file
}
