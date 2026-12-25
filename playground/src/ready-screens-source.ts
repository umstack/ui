import type { FrameworkId } from './framework-preference'
import type { GuideFile, ParsedFrameworkGuide } from './component-docs'
import { FRAMEWORK_IDS } from './framework-preference'
import { screenBaseName, screenFile, screenFromSlug, type ScreenName } from './ready-screens-names'

/** The text of the files that the live screens run from, so the example can never differ from what is shown. */
const sources = import.meta.glob<string>('./screens/**/*', { query: '?raw', import: 'default' })

/** Path of a relative import, with the extension that the import leaves out. */
function resolveImport(from: string, specifier: string): string {
  const path = new URL(specifier, `file:///${from}`).pathname.slice(1)
  const found = ['', '.ts', '.tsx'].map(extension => path + extension).find(file => `./${file}` in sources)
  if (!found) throw new Error(`${from} imports ${specifier}, which is not a screen file`)
  return found
}

/** The file and everything it imports from this folder: all that a person has to copy. */
async function collectFiles(entry: string): Promise<GuideFile[]> {
  const files = new Map<string, GuideFile>()
  const add = async (path: string): Promise<void> => {
    if (files.has(path)) return
    // Keeps its place while the text loads, so the main file stays first.
    files.set(path, { path, language: '', code: '' })
    const code = await sources[`./${path}`]!()
    files.set(path, { path, language: path.slice(path.lastIndexOf('.') + 1), code: code.trimEnd() })
    for (const [, specifier] of code.matchAll(/^\s*(?:import|export)\b(?:[^'"]*?\bfrom)?\s*['"](\.[^'"]+)['"]/gm)) {
      await add(resolveImport(path, specifier!))
    }
  }
  await add(entry)
  return [...files.values()]
}

/** How an application shows the copied screen. */
export function screenUsage(name: ScreenName, framework: FrameworkId, locale: string): { imports: string[]; code: string } {
  const base = screenBaseName(name)
  const file = `./screens/${screenFile(name, framework)}`
  const component = framework === 'web' ? `mount${base}Screen` : `${base}Screen`
  const names = framework === 'vue' || framework === 'svelte' ? component : `{ ${component} }`
  const imports = ["import '@umstack/core/css'", `import ${names} from '${file.replace(/\.tsx?$/, '')}'`]
  const element = `<${component} locale="${locale}" />`
  const code = {
    web: [...imports, '', `${component}(document.querySelector('main')!, { locale: '${locale}' })`],
    react: [...imports, '', 'export function Page() {', `  return ${element}`, '}'],
    solid: [...imports, '', 'export function Page() {', `  return ${element}`, '}'],
    remix: [...imports, '', 'export function Page() {', `  return () => ${element}`, '}'],
    vue: ['<script setup lang="ts">', ...imports, '</script>', '', '<template>', `  ${element}`, '</template>'],
    svelte: ['<script lang="ts">', ...imports.map(line => `  ${line}`), '</script>', '', element],
    angular: [
      ...imports, "import { Component } from '@angular/core'", '',
      '@Component({', "  selector: 'app-root',", `  imports: [${component}],`,
      `  template: \`<${name}-screen locale="${locale}" />\`,`, '})', 'export class App {}',
    ],
  }[framework].join('\n')
  return { imports, code }
}

/** The complete source of a ready screen in every framework. */
export async function loadScreenGuide(slug: string, locale: string): Promise<Record<FrameworkId, ParsedFrameworkGuide> | null> {
  const name = screenFromSlug(slug)
  if (!name) return null
  const guides = await Promise.all(FRAMEWORK_IDS.map(async (framework): Promise<[FrameworkId, ParsedFrameworkGuide]> => {
    const files = await collectFiles(`screens/${screenFile(name, framework)}`)
    const { imports, code } = screenUsage(name, framework, locale)
    return [framework, {
      framework,
      language: files[0]!.language,
      code,
      imports,
      files,
      fallback: false,
      registerWeb: false,
      vueCustomElement: false,
    }]
  }))
  return Object.fromEntries(guides) as Record<FrameworkId, ParsedFrameworkGuide>
}
