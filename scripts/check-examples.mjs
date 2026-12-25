/**
 * Quick check of the example sources against the built workspace packages. It proves that every
 * `@umstack/*` import and `<um-*>` tag in examples/ exists, that published packages do not depend on an
 * example's framework, and that the plain HTML page works in jsdom.
 *
 * It does not install or run Next.js, Nuxt, SvelteKit, Astro, the Angular CLI, TanStack Form or .NET.
 * `pnpm build:examples` does.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { extname, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { recipes } from './example-recipes.mjs'
import { workspacePackages } from './workspace-packages.mjs'

const repoRoot = fileURLToPath(new URL('../', import.meta.url))
const packagesDir = resolve(repoRoot, 'packages')
const examplesDir = resolve(repoRoot, 'examples')

const FORBIDDEN_PUBLISHED_UI_DEPS = new Set([
  'next',
  'nuxt',
  '@nuxt/kit',
  '@sveltejs/kit',
  '@sveltejs/adapter-auto',
  'astro',
  '@astrojs/react',
  '@tanstack/react-form',
  '@tanstack/vue-form',
  '@tanstack/svelte-form',
  '@tanstack/solid-form',
  '@tanstack/angular-form',
  '@tanstack/zod-form-adapter',
  '@angular/forms',
])

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs', '.vue', '.svelte', '.astro', '.html', '.cshtml'])
const TAG_EXTENSIONS = new Set(['.html', '.cshtml', '.astro'])
export const GENERATED_FOLDERS = new Set(['node_modules', 'dist', 'build', 'bin', 'obj', 'out', 'wwwroot', '.next', '.nuxt', '.output', '.svelte-kit', '.astro', '.angular'])

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) return GENERATED_FOLDERS.has(entry.name) ? [] : sourceFiles(path)
    return SOURCE_EXTENSIONS.has(extname(entry.name)) ? [path] : []
  })
}

export async function checkNoExampleDepsInPublishedPackages() {
  const packages = await workspacePackages()
  const violations = []
  for (const { manifest } of packages) {
    if (manifest.private) continue
    for (const section of ['dependencies', 'peerDependencies', 'devDependencies', 'optionalDependencies']) {
      for (const dep of Object.keys(manifest[section] ?? {})) {
        if (FORBIDDEN_PUBLISHED_UI_DEPS.has(dep) || (dep === 'zod' && manifest.name !== '@umstack/mcp')) {
          violations.push(`${manifest.name} (${section}) must not depend on example package "${dep}"`)
        }
      }
    }
  }
  return violations
}

/** Maps every public specifier, such as `@umstack/react/button`, to its built file. */
async function publicSpecifiers() {
  const specifiers = new Map()
  for (const { directory, manifest } of await workspacePackages()) {
    for (const [subpath, target] of Object.entries(manifest.exports ?? {})) {
      const file = typeof target === 'string' ? target : target.import ?? target.svelte ?? target.default ?? target.types
      if (file) specifiers.set(manifest.name + subpath.slice(1), fileURLToPath(new URL(file, directory)))
    }
  }
  return specifiers
}

export function discoverRegisteredWebTags() {
  const registerSource = readFileSync(resolve(packagesDir, 'web/src/register.ts'), 'utf8')
  return new Set([...registerSource.matchAll(/customElements\.define\(['"]([a-z0-9-]+)['"]/g)].map(m => m[1]))
}

export function extractUmstackImports(source) {
  const specifiers = new Set()
  const patterns = [
    /\bimport\s+['"](@umstack\/[^'"]+)['"]/g,
    /\bfrom\s+['"](@umstack\/[^'"]+)['"]/g,
    /modules\s*:\s*\[[^\]]*['"](@umstack\/[^'"]+)['"]/g,
  ]
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      specifiers.add(match[1])
    }
  }
  return [...specifiers]
}

export function extractUmTags(source) {
  const tags = new Set()
  for (const match of source.matchAll(/<(um-[a-z0-9-]+)(?=[\s/>])/g)) {
    tags.add(match[1])
  }
  return [...tags]
}

export function checkSource(file, source, { specifiers, webTags }) {
  const problems = []
  for (const specifier of extractUmstackImports(source)) {
    const target = specifiers.get(specifier)
    if (!target) problems.push(`${file}: "${specifier}" is not a public import`)
    else if (!existsSync(target)) problems.push(`${file}: "${specifier}" is not built. Run \`pnpm build\` first.`)
  }
  if (TAG_EXTENSIONS.has(extname(file))) {
    for (const tag of extractUmTags(source)) {
      if (!webTags.has(tag)) problems.push(`${file}: <${tag}> is not registered in @umstack/web`)
    }
  }
  return problems
}

/** Runs the plain HTML page with the built one-file bundle in jsdom. */
function runPlainHtmlPage() {
  const html = readFileSync(resolve(examplesDir, 'cdn-html/index.html'), 'utf8')
  const cdnPath = resolve(packagesDir, 'web/dist/umstack.cdn.js')
  if (!existsSync(cdnPath)) throw new Error('packages/web/dist/umstack.cdn.js is missing. Run `pnpm --filter @umstack/web build`.')

  const cdnBundle = readFileSync(cdnPath, 'utf8')
  const inlinedHtml = html.replace(
    /<script\s+defer\s+src="[^"]*umstack\.cdn\.js"><\/script>/,
    () => `<script>${cdnBundle}</script>`,
  )
  if (inlinedHtml === html) throw new Error('examples/cdn-html/index.html must load umstack.cdn.js')

  const { JSDOM } = createRequire(resolve(packagesDir, 'web/package.json'))('jsdom')
  const dom = new JSDOM(inlinedHtml, { runScripts: 'dangerously', url: 'https://example.test/' })
  try {
    const { document } = dom.window
    document.querySelector('#theme-toggle button').click()
    if (document.documentElement.dataset.theme !== 'dark') {
      throw new Error('examples/cdn-html theme toggle did not set data-theme="dark"')
    }
    const inputs = document.querySelectorAll('um-input input')
    inputs[0].value = 'Iryna Bondar'
    inputs[1].value = 'iryna@example.ua'
    const form = document.querySelector('#contact-form')
    const submitter = form.querySelector('um-button[type="submit"] button')
    form.requestSubmit(submitter)
    const parsed = JSON.parse(document.querySelector('#form-result').textContent)
    if (parsed.name !== 'Iryna Bondar' || parsed.email !== 'iryna@example.ua' || parsed.intent !== 'send') {
      throw new Error(`examples/cdn-html submitted unexpected payload: ${JSON.stringify(parsed)}`)
    }
  } finally {
    dom.window.close()
  }
}

export async function checkExamples() {
  const names = readdirSync(examplesDir, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name).sort()
  const problems = await checkNoExampleDepsInPublishedPackages()
  const context = { specifiers: await publicSpecifiers(), webTags: discoverRegisteredWebTags() }

  for (const name of names) {
    for (const file of sourceFiles(resolve(examplesDir, name))) {
      problems.push(...checkSource(relative(repoRoot, file), readFileSync(file, 'utf8'), context))
    }
    // The plain HTML page has no framework to build with, so it runs here.
    if (name !== 'cdn-html' && !recipes[name]) problems.push(`examples/${name}: scripts/example-recipes.mjs has no build recipe for it`)
  }

  runPlainHtmlPage()
  return { names, problems }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { names, problems } = await checkExamples()
  if (problems.length) {
    console.error(`The example sources have ${problems.length} problems:\n${problems.map(problem => `  - ${problem}`).join('\n')}`)
    process.exitCode = 1
  } else {
    console.log(`Checked the @umstack imports and um-* tags of ${names.length} examples and ran the plain HTML page.`)
    console.log('No framework was installed or built. Run `pnpm build:examples` for that.')
  }
}
