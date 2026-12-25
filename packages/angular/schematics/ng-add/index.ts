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
  read(path: string): Uint8Array | Buffer | null
  overwrite(path: string, content: Uint8Array | Buffer | string): void
}

export interface SchematicContext {
  logger?: SchematicLogger
  addTask?: (task: unknown) => unknown
}

export const UMSTACK_CORE_STYLESHEET = 'node_modules/@umstack/core/dist/index.css'
export const DEFAULT_CORE_VERSION = '^0.1.0'

interface AngularArchitectTarget {
  options?: {
    styles?: (string | { input?: string })[]
    index?: string | { input?: string }
  }
}

interface AngularProject {
  projectType?: string
  root?: string
  sourceRoot?: string
  architect?: {
    build?: AngularArchitectTarget
    test?: AngularArchitectTarget
  }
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
  const names = Object.keys(projects)
  if (names.length === 0) {
    throw new Error('angular.json has no projects to configure for @umstack/angular.')
  }
  if (requested) {
    if (!projects[requested]) {
      throw new Error(`Project "${requested}" was not found in angular.json. Available projects: ${names.join(', ')}.`)
    }
    return requested
  }
  if (workspace.defaultProject && projects[workspace.defaultProject]) {
    return workspace.defaultProject
  }
  const applications = names.filter(name => projects[name]?.projectType === 'application')
  if (applications.length === 1) return applications[0]!
  if (names.length === 1) return names[0]!
  throw new Error(
    `Multiple Angular projects found (${names.join(', ')}). Re-run with --project=<name>.`,
  )
}

function resolveIndexHtmlPath(project: AngularProject): string {
  const indexOption = project.architect?.build?.options?.index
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
      const workspace = JSON.parse(workspaceText) as AngularWorkspace
      const projectName = resolveProjectName(workspace, options.project)
      const project = workspace.projects![projectName]!

      if (!options.skipCss) {
        let stylesChanged = false
        for (const targetName of ['build', 'test'] as const) {
          const target = project.architect?.[targetName]
          if (!target) continue
          if (targetName === 'test' && !target.options) continue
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
