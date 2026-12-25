import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ngAdd, UMSTACK_CORE_STYLESHEET, type SchematicContext, type SchematicTree } from '../schematics/ng-add/index.js'

function createMemoryTree(initial: Record<string, string>): SchematicTree & { readText(path: string): string } {
  const files = new Map<string, string>(Object.entries(initial))
  return {
    exists(path) {
      return files.has(path)
    },
    read(path) {
      const text = files.get(path)
      return text === undefined ? null : new TextEncoder().encode(text)
    },
    overwrite(path, content) {
      files.set(path, typeof content === 'string' ? content : new TextDecoder().decode(content))
    },
    readText(path) {
      const value = files.get(path)
      if (value === undefined) throw new Error(`Missing file in test tree: ${path}`)
      return value
    },
  }
}

function createWorkspaceFiles(extraProjects: Record<string, unknown> = {}) {
  return {
    'package.json': JSON.stringify({
      name: 'demo-angular-app',
      dependencies: {
        '@angular/common': '^22.3.4',
        '@angular/core': '^22.3.4',
      },
    }, null, 2),
    'angular.json': JSON.stringify({
      version: 1,
      projects: {
        web: {
          projectType: 'application',
          root: '',
          sourceRoot: 'src',
          architect: {
            build: {
              options: {
                index: 'src/index.html',
                styles: ['src/styles.css'],
              },
            },
            test: {
              options: {
                styles: ['src/styles.css'],
              },
            },
          },
        },
        ...extraProjects,
      },
    }, null, 2),
    'src/index.html': '<!doctype html>\n<html lang="uk">\n<head><title>Demo</title></head>\n<body><app-root></app-root></body>\n</html>\n',
  }
}

describe('@umstack/angular ng-add schematic (Item 711)', () => {
  it('adds @umstack/core dependency, configures angular.json styles, applies theme, and schedules install', () => {
    const tree = createMemoryTree(createWorkspaceFiles())
    const logs: string[] = []
    const tasks: unknown[] = []
    const context: SchematicContext = {
      logger: { info: msg => logs.push(msg), warn: msg => logs.push(`WARN:${msg}`) },
      addTask: task => tasks.push(task),
    }

    ngAdd({ theme: 'dark' })(tree, context)

    const pkg = JSON.parse(tree.readText('package.json'))
    expect(pkg.dependencies['@umstack/core']).toMatch(/^\^\d+\.\d+\.\d+/)

    const angularJson = JSON.parse(tree.readText('angular.json'))
    expect(angularJson.projects.web.architect.build.options.styles).toEqual([
      UMSTACK_CORE_STYLESHEET,
      'src/styles.css',
    ])
    expect(angularJson.projects.web.architect.test.options.styles).toEqual([
      UMSTACK_CORE_STYLESHEET,
      'src/styles.css',
    ])
    expect(tree.readText('src/index.html')).toContain('<html lang="uk" data-theme="dark">')
    expect(tasks).toHaveLength(1)
    expect(logs.some(line => line.includes('@umstack/core'))).toBe(true)
  })

  it('is idempotent when executed twice and updates existing data-theme attributes cleanly', () => {
    const tree = createMemoryTree(createWorkspaceFiles())
    ngAdd({ theme: 'dark' })(tree)
    ngAdd({ theme: 'light' })(tree)

    const angularJson = JSON.parse(tree.readText('angular.json'))
    expect(angularJson.projects.web.architect.build.options.styles).toEqual([
      UMSTACK_CORE_STYLESHEET,
      'src/styles.css',
    ])
    expect(tree.readText('src/index.html')).toContain('<html lang="uk" data-theme="light">')
    expect(tree.readText('src/index.html')).not.toContain('data-theme="dark"')
  })

  it('supports multi-project workspaces with --project and rejects ambiguous or unknown project names', () => {
    const multiFiles = createWorkspaceFiles({
      admin: {
        projectType: 'application',
        root: 'projects/admin',
        sourceRoot: 'projects/admin/src',
        architect: {
          build: { options: { styles: ['projects/admin/src/styles.css'] } },
        },
      },
    })

    const ambiguousTree = createMemoryTree(multiFiles)
    expect(() => ngAdd()(ambiguousTree)).toThrow(/--project=/)

    const unknownTree = createMemoryTree(multiFiles)
    expect(() => ngAdd({ project: 'missing' })(unknownTree)).toThrow(/not found/)

    const targetedTree = createMemoryTree(multiFiles)
    ngAdd({ project: 'admin', skipInstall: true })(targetedTree)
    const angularJson = JSON.parse(targetedTree.readText('angular.json'))
    expect(angularJson.projects.admin.architect.build.options.styles[0]).toBe(UMSTACK_CORE_STYLESHEET)
    expect(angularJson.projects.web.architect.build.options.styles).toEqual(['src/styles.css'])
  })

  it('respects skipCss, skipPackageJson, skipInstall and fails clearly when angular.json is absent', () => {
    const noWorkspace = createMemoryTree({ 'package.json': '{"name":"app"}' })
    expect(() => ngAdd()(noWorkspace)).toThrow(/angular\.json/)

    const skipAllTree = createMemoryTree({ 'package.json': '{"name":"app"}' })
    expect(() => ngAdd({ skipCss: true, skipPackageJson: true, skipInstall: true })(skipAllTree)).not.toThrow()
    expect(JSON.parse(skipAllTree.readText('package.json'))).toEqual({ name: 'app' })
  })

  it('emits valid collection.json, schema.json, and require()-loadable CJS factory in dist/schematics/', () => {
    const pkgRoot = resolve(import.meta.dirname, '..')
    const collectionPath = resolve(pkgRoot, 'dist/schematics/collection.json')
    const schemaPath = resolve(pkgRoot, 'dist/schematics/ng-add/schema.json')
    const factoryPath = resolve(pkgRoot, 'dist/schematics/ng-add/index.cjs')

    expect(existsSync(collectionPath)).toBe(true)
    expect(existsSync(schemaPath)).toBe(true)
    expect(existsSync(factoryPath)).toBe(true)

    const collection = JSON.parse(readFileSync(collectionPath, 'utf8'))
    expect(collection.schematics['ng-add'].factory).toBe('./ng-add/index.cjs#ngAdd')
    expect(collection.schematics['ng-add'].schema).toBe('./ng-add/schema.json')

    const requireFromDist = createRequire(import.meta.url)
    const loaded = requireFromDist(factoryPath) as { ngAdd?: typeof ngAdd }
    expect(typeof loaded.ngAdd).toBe('function')

    const tree = createMemoryTree(createWorkspaceFiles())
    loaded.ngAdd!({ theme: 'light' })(tree)
    expect(tree.readText('src/index.html')).toContain('data-theme="light"')
  })
})
