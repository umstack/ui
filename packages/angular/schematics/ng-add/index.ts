export interface NgAddOptions {
  project?: string
  theme?: 'system' | 'light' | 'dark'
  skipCss?: boolean
  skipPackageJson?: boolean
  skipInstall?: boolean
}

export interface SchematicLogger {
  info(message: string): void
  warn?(message: string): void
}

export interface SchematicTree {
  exists(path: string): boolean
  read(path: string): Uint8Array | null
  overwrite(path: string, content: Uint8Array | string): void
}

export interface SchematicContext {
  logger?: SchematicLogger
  addTask?: (task: unknown) => unknown
}

export const UMSTACK_CORE_STYLESHEET = 'node_modules/@umstack/core/dist/index.css'
export const DEFAULT_CORE_VERSION = '^0.1.0'

interface AngularArchitectTarget {
  builder?: string
  options?: {
    styles?: (string | { input?: string })[]
    index?: string | { input?: string }
  }
}

interface AngularProject {
  projectType?: string
  root?: string
  sourceRoot?: string
  architect?: AngularTargets
  /** The workspace format allows this name for `architect` too. */
  targets?: AngularTargets
}

interface AngularTargets {
  build?: AngularArchitectTarget
  test?: AngularArchitectTarget
}

interface AngularWorkspace {
  defaultProject?: string
  projects?: Record<string, AngularProject>
}

interface PackageManifest {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}

function readText(tree: SchematicTree, path: string): string | null {
  if (!tree.exists(path)) return null
  const raw = tree.read(path)
  if (!raw) return null
  return typeof raw === 'string' ? raw : new TextDecoder().decode(raw)
}

function parseWorkspace(text: string): AngularWorkspace {
  try {
    return JSON.parse(text) as AngularWorkspace
  } catch (cause) {
    // Angular accepts comments in this file. Writing it back would delete them.
    throw new Error(
      `angular.json could not be edited because it is not plain JSON (comments or trailing commas). Add "${UMSTACK_CORE_STYLESHEET}" to the "styles" of your project, then run the command again with --skip-css.`,
      { cause },
    )
  }
}

/** The unit-test and library builders reject an unknown `styles` option; Karma has its own list. */
function targetsWithStyles(targets: AngularTargets): AngularArchitectTarget[] {
  const usesKarma = targets.test?.builder?.endsWith(':karma') && targets.test.options
  return [targets.build!, ...(usesKarma ? [targets.test!] : [])]
}

function hasUmstackStylesheet(styles: readonly (string | { input?: string })[]): boolean {
  return styles.some((entry) => {
    const target = typeof entry === 'string' ? entry : entry.input ?? ''
    return (
      target === UMSTACK_CORE_STYLESHEET ||
      target === '@umstack/core/css' ||
      target.includes('@umstack/core/dist/index.css') ||
      target.includes('@umstack/core/src/css/index.css')
    )
  })
}

function resolveProjectName(workspace: AngularWorkspace, requested?: string): string {
  const projects = workspace.projects ?? {}
  const applications = Object.keys(projects).filter(name => projects[name]!.projectType === 'application')
  const choices = applications.join(', ') || 'none'
  if (requested) {
    if (!projects[requested]) {
      throw new Error(`Project "${requested}" was not found in angular.json. Applications: ${choices}.`)
    }
    if (!applications.includes(requested)) {
      throw new Error(`Project "${requested}" is a library. Only an application loads global styles. Applications: ${choices}.`)
    }
    return requested
  }
  if (workspace.defaultProject && applications.includes(workspace.defaultProject)) return workspace.defaultProject
  if (applications.length === 1) return applications[0]!
  if (applications.length === 0) {
    throw new Error('angular.json has no application to configure for @umstack/angular.')
  }
  throw new Error(`Multiple Angular applications found (${choices}). Re-run with --project=<name>.`)
}

const targetsOf = (project: AngularProject): AngularTargets => project.architect ?? project.targets ?? {}

function resolveIndexHtmlPath(project: AngularProject): string {
  const indexOption = targetsOf(project).build?.options?.index
  if (typeof indexOption === 'string' && indexOption.trim()) return indexOption
  if (indexOption && typeof indexOption === 'object' && typeof indexOption.input === 'string' && indexOption.input.trim()) {
    return indexOption.input
  }
  const sourceRoot = project.sourceRoot ?? (project.root ? `${project.root}/src` : 'src')
  return `${sourceRoot.replace(/\/+$/, '')}/index.html`
}

function applyThemeAttribute(html: string, theme: 'light' | 'dark'): string {
  return html.replace(/<html\b([^>]*)>/i, (_match, attrs: string) => {
    if (/\bdata-theme\s*=\s*['"][^'"]*['"]/i.test(attrs)) {
      return `<html${attrs.replace(/\bdata-theme\s*=\s*['"][^'"]*['"]/i, `data-theme="${theme}"`)}>`
    }
    const separator = attrs.length === 0 || attrs.startsWith(' ') ? '' : ' '
    return `<html${separator}${attrs} data-theme="${theme}">`.replace('<html  ', '<html ')
  })
}

function sortRecord(record: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)))
}

export function ngAdd(options: NgAddOptions = {}) {
  return (tree: SchematicTree, context?: SchematicContext): SchematicTree => {
    const coreVersion = (globalThis as { __UMSTACK_ANGULAR_CORE_VERSION__?: string }).__UMSTACK_ANGULAR_CORE_VERSION__ ?? DEFAULT_CORE_VERSION
    let packageJsonUpdated = false

    if (!options.skipPackageJson) {
      const packageText = readText(tree, 'package.json')
      if (packageText !== null) {
        const pkg = JSON.parse(packageText) as PackageManifest
        pkg.dependencies ??= {}
        if (!pkg.dependencies['@umstack/core'] && !pkg.devDependencies?.['@umstack/core']) {
          pkg.dependencies['@umstack/core'] = coreVersion
          pkg.dependencies = sortRecord(pkg.dependencies)
          tree.overwrite('package.json', `${JSON.stringify(pkg, null, 2)}\n`)
          packageJsonUpdated = true
          context?.logger?.info(`Added @umstack/core (${coreVersion}) to package.json.`)
        }
      }
    }

    const needsWorkspace = !options.skipCss || options.theme === 'light' || options.theme === 'dark'
    if (needsWorkspace) {
      const workspaceText = readText(tree, 'angular.json')
      if (workspaceText === null) {
        throw new Error('Could not find angular.json in the workspace root. Run `ng add @umstack/angular` inside an Angular workspace.')
      }
      const workspace = parseWorkspace(workspaceText)
      const projectName = resolveProjectName(workspace, options.project)
      const project = workspace.projects![projectName]!

      if (!options.skipCss) {
        const targets = targetsOf(project)
        if (!targets.build) {
          throw new Error(`Project "${projectName}" has no build target in angular.json. Load "${UMSTACK_CORE_STYLESHEET}" yourself and run the command again with --skip-css.`)
        }
        let stylesChanged = false
        for (const target of targetsWithStyles(targets)) {
          target.options ??= {}
          target.options.styles ??= []
          if (!hasUmstackStylesheet(target.options.styles)) {
            target.options.styles.unshift(UMSTACK_CORE_STYLESHEET)
            stylesChanged = true
          }
        }
        if (stylesChanged) {
          tree.overwrite('angular.json', `${JSON.stringify(workspace, null, 2)}\n`)
          context?.logger?.info(`Added ${UMSTACK_CORE_STYLESHEET} to "${projectName}" in angular.json.`)
        }
      }

      if (options.theme === 'light' || options.theme === 'dark') {
        const indexPath = resolveIndexHtmlPath(project)
        const html = readText(tree, indexPath)
        if (html !== null) {
          const updated = applyThemeAttribute(html, options.theme)
          if (updated !== html) {
            tree.overwrite(indexPath, updated)
            context?.logger?.info(`Configured data-theme="${options.theme}" in ${indexPath}.`)
          }
        } else {
          context?.logger?.warn?.(`Skipped theme attribute: ${indexPath} was not found.`)
        }
      }
    }

    if (packageJsonUpdated && !options.skipInstall && context?.addTask) {
      context.addTask({
        toConfiguration() {
          return { name: 'node-package', options: { command: 'install' } }
        },
      })
    }

    context?.logger?.info('umstack for Angular is ready. Import standalone components directly from "@umstack/angular" or subpaths such as "@umstack/angular/button".')
    return tree
  }
}
