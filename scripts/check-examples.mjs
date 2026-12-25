import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { extname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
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

function requireFrom(pkgFolder, target) {
  const req = createRequire(resolve(packagesDir, pkgFolder, 'package.json'))
  return req.resolve(target)
}

function loadFrom(pkgFolder, target) {
  return import(pathToFileURL(requireFrom(pkgFolder, target)).href)
}

function walkFiles(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.next' || entry.name === '.nuxt' || entry.name === '.svelte-kit' || entry.name === 'bin' || entry.name === 'obj') {
      continue
    }
    const full = resolve(dir, entry.name)
    if (entry.isDirectory()) walkFiles(full, files)
    else if (SOURCE_EXTENSIONS.has(extname(entry.name))) files.push(full)
  }
  return files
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

export async function buildPackageExportsIndex() {
  const packages = await workspacePackages()
  const index = new Map()
  for (const { directory, manifest } of packages) {
    if (!manifest.name?.startsWith('@umstack/')) continue
    const dirPath = fileURLToPath(directory)
    const exportsMap = new Map()
    for (const [subpath, target] of Object.entries(manifest.exports ?? {})) {
      const specifier = subpath === '.' ? manifest.name : `${manifest.name}/${subpath.slice(2)}`
      const runtime = typeof target === 'string' ? target : target.import ?? target.svelte ?? target.default ?? target.types
      if (runtime) exportsMap.set(specifier, resolve(dirPath, runtime))
    }
    index.set(manifest.name, { dirPath, manifest, exportsMap })
  }
  return index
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

function checkImportsAndTags(exampleDir, exportsIndex, webTags) {
  const errors = []
  const files = walkFiles(exampleDir)
  const umstackAliases = []
  for (const { exportsMap } of exportsIndex.values()) {
    for (const [specifier, resolvedPath] of exportsMap) {
      umstackAliases.push({ find: new RegExp(`^${specifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), replacement: resolvedPath })
    }
  }

  for (const file of files) {
    const content = readFileSync(file, 'utf8')
    const rel = relative(repoRoot, file)
    for (const specifier of extractUmstackImports(content)) {
      const pkgName = specifier.split('/').slice(0, 2).join('/')
      const pkg = exportsIndex.get(pkgName)
      if (!pkg) {
        errors.push(`${rel}: unknown workspace package "${pkgName}"`)
        continue
      }
      const target = pkg.exportsMap.get(specifier)
      if (!target) {
        errors.push(`${rel}: "${specifier}" is not an exported subpath of ${pkgName}`)
      } else if (!existsSync(target)) {
        errors.push(`${rel}: built output missing for "${specifier}" (${relative(repoRoot, target)}). Run \`pnpm build\` first.`)
      }
    }

    if (file.endsWith('.html') || file.endsWith('.cshtml') || file.endsWith('.astro')) {
      for (const tag of extractUmTags(content)) {
        if (!webTags.has(tag)) {
          errors.push(`${rel}: <${tag}> is not registered in @umstack/web`)
        }
      }
    }
  }

  return { errors, umstackAliases }
}

async function bundleWithVite(vite, entryCode, options = {}) {
  const virtualId = '\0umstack-example-check-entry'
  const { root = repoRoot, aliases = [], plugins = [], external = [] } = options
  const result = await vite.build({
    root,
    configFile: false,
    envFile: false,
    publicDir: false,
    mode: 'production',
    logLevel: 'error',
    oxc: {
      jsx: {
        runtime: 'automatic',
      },
    },
    resolve: { alias: aliases },
    plugins: [
      {
        name: 'umstack-example-virtual-entry',
        enforce: 'pre',
        resolveId(id) {
          if (id === 'virtual:example-entry') return virtualId
          return undefined
        },
        load(id) {
          if (id === virtualId) return entryCode
          return undefined
        },
      },
      ...plugins,
    ],
    build: {
      write: false,
      modulePreload: false,
      reportCompressedSize: false,
      rolldownOptions: {
        input: 'virtual:example-entry',
        external,
      },
    },
  })
  const outputs = Array.isArray(result) ? result.flatMap(item => item.output) : result.output
  const chunks = outputs.filter(item => item.type === 'chunk')
  if (chunks.length === 0) throw new Error('Vite build produced no JS chunks')
  return chunks
}

async function checkNextjs(exampleDir, vite, aliases) {
  const pageSrc = readFileSync(resolve(exampleDir, 'app/page.tsx'), 'utf8')
  const summarySrc = readFileSync(resolve(exampleDir, 'app/components/CourseSummary.tsx'), 'utf8')
  const formSrc = readFileSync(resolve(exampleDir, 'app/components/EnrollmentForm.tsx'), 'utf8')

  if (/^\s*['"]use client['"]/.test(pageSrc)) throw new Error('examples/nextjs/app/page.tsx should stay a Server Component (no "use client")')
  if (/^\s*['"]use client['"]/.test(summarySrc)) throw new Error('examples/nextjs/app/components/CourseSummary.tsx should stay a Server Component')
  if (!/^\s*['"]use client['"]/.test(formSrc)) throw new Error('examples/nextjs/app/components/EnrollmentForm.tsx must start with "use client"')

  const entry = `
    export { default as RootLayout } from ${JSON.stringify(resolve(exampleDir, 'app/layout.tsx'))};
    export { default as HomePage } from ${JSON.stringify(resolve(exampleDir, 'app/page.tsx'))};
    export { EnrollmentForm } from ${JSON.stringify(resolve(exampleDir, 'app/components/EnrollmentForm.tsx'))};
  `
  await bundleWithVite(vite, entry, {
    root: exampleDir,
    aliases,
    external: ['react', 'react-dom', 'react/jsx-runtime', 'next'],
  })
  return 'built Server + Client Component modules with Vite 8 against @umstack/react'
}

async function checkNuxt(exampleDir, vite, aliases) {
  const nuxtMod = await import(pathToFileURL(resolve(packagesDir, 'vue/dist/nuxt.js')).href)
  const hooks = new Map()
  const fakeNuxt = {
    options: { css: [], build: { transpile: [] }, umstack: { prefix: 'Um', css: true, composables: true } },
    hook(name, fn) {
      const list = hooks.get(name) ?? []
      list.push(fn)
      hooks.set(name, list)
    },
  }
  nuxtMod.default(undefined, fakeNuxt)
  const registered = []
  for (const fn of hooks.get('components:extend') ?? []) fn(registered)
  const byPascal = new Map(registered.map(item => [item.pascalName, item]))

  const pageFile = resolve(exampleDir, 'app/pages/index.vue')
  const pageSrc = readFileSync(pageFile, 'utf8')
  const usedTags = [...new Set([...pageSrc.matchAll(/<(Um[A-Z][A-Za-z0-9]*)/g)].map(m => m[1]))]
  if (usedTags.length === 0) throw new Error('examples/nuxt/app/pages/index.vue should use auto-imported <Um*> components')

  const autoImportLines = []
  for (const tag of usedTags) {
    const reg = byPascal.get(tag)
    if (!reg) throw new Error(`examples/nuxt uses <${tag}> which was not registered by @umstack/vue/nuxt`)
    autoImportLines.push(`import { ${reg.export} as ${tag} } from ${JSON.stringify(reg.filePath)};`)
  }

  const vuePlugin = (await loadFrom('vue', '@vitejs/plugin-vue')).default
  const sfcWithImports = pageSrc.replace('<script setup lang="ts">', `<script setup lang="ts">\n${autoImportLines.join('\n')}`)
  const tempFile = resolve(mkdtempSync(join(tmpdir(), 'umstack-nuxt-check-')), 'index.vue')
  try {
    writeFileSync(tempFile, sfcWithImports)
    await bundleWithVite(vite, `export { default } from ${JSON.stringify(tempFile)};`, {
      root: exampleDir,
      aliases,
      plugins: [vuePlugin()],
      external: ['vue'],
    })
  } finally {
    rmSync(resolve(tempFile, '..'), { recursive: true, force: true })
  }
  return `auto-imported ${usedTags.length} components via @umstack/vue/nuxt and built Vue 3 SFC with Vite 8`
}

async function checkSvelteKit(exampleDir, vite, aliases) {
  if (existsSync(resolve(exampleDir, 'svelte.config.js')) || existsSync(resolve(exampleDir, 'svelte.config.ts'))) {
    throw new Error('examples/sveltekit must follow SvelteKit 3 (no svelte.config.js; configure in vite.config.ts)')
  }
  const viteCfg = readFileSync(resolve(exampleDir, 'vite.config.ts'), 'utf8')
  if (!viteCfg.includes('sveltekit(')) throw new Error('examples/sveltekit/vite.config.ts must configure sveltekit()')
  const pkg = JSON.parse(readFileSync(resolve(exampleDir, 'package.json'), 'utf8'))
  if (!pkg.imports?.['#lib/*']) throw new Error('examples/sveltekit/package.json should declare SvelteKit 3 "#lib/*" subpath imports')

  const svelteCompiler = await loadFrom('svelte', 'svelte/compiler')
  const compile = svelteCompiler.compile ?? svelteCompiler.default?.compile
  for (const rel of ['src/routes/+layout.svelte', 'src/routes/+page.svelte']) {
    const filename = resolve(exampleDir, rel)
    const source = readFileSync(filename, 'utf8')
    for (const generate of ['client', 'server']) {
      const compiled = compile(source, { filename, generate, dev: false })
      if (!compiled.js.code) throw new Error(`Failed to compile ${rel} for ${generate}`)
    }
  }

  const { svelte } = await loadFrom('svelte', '@sveltejs/vite-plugin-svelte')
  await bundleWithVite(vite, `export { default } from ${JSON.stringify(resolve(exampleDir, 'src/routes/+page.svelte'))};`, {
    root: exampleDir,
    aliases,
    plugins: [svelte()],
    external: ['svelte', /^svelte\//],
  })
  return 'compiled +layout.svelte and +page.svelte for Svelte 5 client + server and bundled with Vite 8'
}

async function checkAspNetRazor(exampleDir) {
  const csproj = readFileSync(resolve(exampleDir, 'UmstackRazorExample.csproj'), 'utf8')
  if (!/<TargetFramework>net(10|11)\.0<\/TargetFramework>/.test(csproj)) {
    throw new Error('examples/aspnet-razor must target net10.0 or net11.0')
  }
  const razor = readFileSync(resolve(exampleDir, 'Pages/Index.cshtml'), 'utf8')
  if (!razor.includes('@Html.AntiForgeryToken()')) {
    throw new Error('examples/aspnet-razor/Pages/Index.cshtml must include @Html.AntiForgeryToken()')
  }

  const cdnBundle = readFileSync(resolve(packagesDir, 'web/dist/umstack.cdn.js'), 'utf8')
  const { JSDOM } = createRequire(resolve(packagesDir, 'web/package.json'))('jsdom')
  // Render a realistic Razor HTML snapshot with server-side validation error and anti-forgery token.
  const renderedHtml = `<!doctype html><html><head></head><body>
    <form method="post">
      <input name="__RequestVerificationToken" type="hidden" value="token-123" />
      <um-input name="FullName" label="Full name" value="Olena Koval" required></um-input>
      <um-input name="Email" type="email" label="Email" value="invalid" validation-state="invalid" error-message="Enter a valid email address." required></um-input>
      <um-select name="Faculty" label="Faculty" value="cs" options='[{"value":"cs","label":"Computer Science"},{"value":"math","label":"Mathematics"}]'></um-select>
      <um-textarea name="Notes" label="Notes" value="Evening track"></um-textarea>
      <um-checkbox name="AcceptedTerms" value="true" checked required>Confirm</um-checkbox>
      <um-button type="submit" name="intent" value="submit">Submit</um-button>
    </form>
    <script>${cdnBundle}</script>
  </body></html>`

  const dom = new JSDOM(renderedHtml, { runScripts: 'dangerously', url: 'https://example.test/' })
  try {
    const form = dom.window.document.querySelector('form')
    const submitter = form.querySelector('um-button[type="submit"] button')
    const data = Object.fromEntries(new dom.window.FormData(form, submitter).entries())
    if (data.FullName !== 'Olena Koval' || data.Faculty !== 'cs' || data.AcceptedTerms !== 'true' || data.__RequestVerificationToken !== 'token-123') {
      throw new Error(`ASP.NET Razor FormData mismatch: ${JSON.stringify(data)}`)
    }
    if (!form.textContent.includes('Enter a valid email address.')) {
      throw new Error('ASP.NET Razor server error message did not render inside <um-input>')
    }
  } finally {
    dom.window.close()
  }

  const dotnetCheck = spawnSync('dotnet', ['--version'], { encoding: 'utf8' })
  if (dotnetCheck.status === 0) {
    const dotnetTmp = mkdtempSync(join(tmpdir(), 'umstack-razor-build-'))
    try {
      const built = spawnSync(
        'dotnet',
        [
          'build',
          '--nologo',
          '-o',
          join(dotnetTmp, 'bin'),
          `-p:BaseIntermediateOutputPath=${join(dotnetTmp, 'obj')}/`,
        ],
        { cwd: exampleDir, encoding: 'utf8' },
      )
      if (built.status !== 0) {
        throw new Error(`dotnet build failed:\n${built.stdout}\n${built.stderr}`)
      }
      return `built with dotnet ${dotnetCheck.stdout.trim()} and verified Razor form + um-* runtime`
    } finally {
      rmSync(dotnetTmp, { recursive: true, force: true })
    }
  }
  return 'verified Razor markup, um-* tags, anti-forgery token, and FormData runtime (dotnet SDK not installed on host)'
}

async function checkAstro(exampleDir, vite, aliases) {
  const astroPage = readFileSync(resolve(exampleDir, 'src/pages/index.astro'), 'utf8')
  const scriptMatches = [...astroPage.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)]
  if (scriptMatches.length === 0) throw new Error('examples/astro/src/pages/index.astro should include a <script> importing @umstack/web')

  const islandEntry = `
    ${scriptMatches.map(m => m[1]).join('\n')}
    export { ContactIsland } from ${JSON.stringify(resolve(exampleDir, 'src/components/ContactIsland.tsx'))};
  `
  await bundleWithVite(vite, islandEntry, {
    root: exampleDir,
    aliases,
    external: ['react', 'react-dom', 'react/jsx-runtime'],
  })
  return 'built Astro Web Component <script> + React ContactIsland with Vite 8'
}

async function checkCdnHtml(exampleDir) {
  const htmlPath = resolve(exampleDir, 'index.html')
  const html = readFileSync(htmlPath, 'utf8')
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
  return 'executed plain index.html with built one-file umstack.cdn.js, theme toggle, and form submit'
}

async function checkTanStackForm(exampleDir, vite, aliases) {
  const source = readFileSync(resolve(exampleDir, 'src/RegistrationForm.tsx'), 'utf8')
  if (/from\s+['"]@tanstack\/zod-form-adapter['"]/.test(source)) {
    throw new Error('examples/tanstack-form should use TanStack Form v1 Standard Schema directly without @tanstack/zod-form-adapter')
  }
  await bundleWithVite(vite, `export * from ${JSON.stringify(resolve(exampleDir, 'src/RegistrationForm.tsx'))};`, {
    root: exampleDir,
    aliases,
    external: ['react', 'react-dom', 'react/jsx-runtime', '@tanstack/react-form', 'zod'],
  })
  return 'built TanStack Form v1 + Standard Schema React recipe with Vite 8 against @umstack/react'
}

async function checkAngularSignalForms(exampleDir) {
  // Compile with Angular 22's real `ngc` strict template compiler using a temporary tsconfig
  // and minimal ambient type declarations for `@angular/forms/signals` (example dep stays out of published packages).
  const tempDir = mkdtempSync(join(tmpdir(), 'umstack-ng-signals-check-'))
  try {
    const ambientSignals = resolve(tempDir, 'angular-forms-signals.d.ts')
    writeFileSync(ambientSignals, `
      declare module '@angular/forms/signals' {
        import { InputSignal, ModelSignal, WritableSignal, ɵɵDirectiveDeclaration } from '@angular/core';
        export interface ValidationError { readonly kind?: string; readonly message?: string }
        export interface FieldState<T> {
          value: WritableSignal<T>;
          name(): string;
          disabled(): boolean;
          readonly(): boolean;
          required(): boolean;
          touched(): boolean;
          valid(): boolean;
          invalid(): boolean;
          submitting(): boolean;
          errors(): readonly ValidationError[];
        }
        export type FieldTree<T> = (() => FieldState<T>) & { [K in keyof T]: FieldTree<T[K]> };
        export type SchemaPath<T> = { [K in keyof T]: unknown };
        export interface FormValueControl<T> {
          readonly value: ModelSignal<T>;
          readonly disabled?: InputSignal<boolean>;
          readonly readonly?: InputSignal<boolean>;
          readonly required?: InputSignal<boolean>;
        }
        export interface FormCheckboxControl {
          readonly checked: ModelSignal<boolean>;
          readonly disabled?: InputSignal<boolean>;
          readonly readonly?: InputSignal<boolean>;
          readonly required?: InputSignal<boolean>;
        }
        export function form<T extends Record<string, unknown>>(model: WritableSignal<T>, schema?: (path: SchemaPath<T>) => void): FieldTree<T>;
        export function required(path: unknown, options?: { message?: string }): void;
        export function email(path: unknown, options?: { message?: string }): void;
        export function minLength(path: unknown, length: number, options?: { message?: string }): void;
        export function submit<T>(field: FieldTree<T>, action: (current: FieldTree<T>) => Promise<void> | void): Promise<void>;
        export class FormField<T = unknown> {
          formField: FieldTree<T>;
          static ɵdir: ɵɵDirectiveDeclaration<FormField<any>, '[formField]', never, { 'formField': { 'alias': 'formField'; 'required': true } }, {}, never, never, true, never>;
          static ɵfac: unknown;
        }
      }
    `)
    const controlsCopy = resolve(tempDir, 'signal-form-controls.ts')
    const formCopy = resolve(tempDir, 'registration-signal-form.component.ts')
    writeFileSync(controlsCopy, readFileSync(resolve(exampleDir, 'src/signal-form-controls.ts'), 'utf8'))
    writeFileSync(formCopy, readFileSync(resolve(exampleDir, 'src/registration-signal-form.component.ts'), 'utf8'))
    const tsconfigPath = resolve(tempDir, 'tsconfig.json')
    writeFileSync(tsconfigPath, JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'bundler',
        strict: true,
        skipLibCheck: true,
        experimentalDecorators: true,
        rootDir: tempDir,
        outDir: resolve(tempDir, 'out'),
        paths: {
          '@angular/core': [resolve(packagesDir, 'angular/node_modules/@angular/core/types/core.d.ts')],
          '@angular/common': [resolve(packagesDir, 'angular/node_modules/@angular/common/types/common.d.ts')],
          '@umstack/core': [resolve(packagesDir, 'core/dist/index.d.ts')],
          '@umstack/angular/*': [resolve(packagesDir, 'angular/dist/*.component.d.ts')],
        },
      },
      angularCompilerOptions: {
        compilationMode: 'partial',
        strictTemplates: true,
      },
      files: [ambientSignals, controlsCopy, formCopy],
    }, null, 2))

    const ngcBin = resolve(packagesDir, 'angular/node_modules/.bin/ngc')
    const result = spawnSync(ngcBin, ['-p', tsconfigPath], { encoding: 'utf8' })
    if (result.status !== 0) {
      throw new Error(`ngc strict template compilation failed:\n${result.stdout}\n${result.stderr}`)
    }
    return 'compiled Angular 22 Signal Forms components with ngc strictTemplates against @umstack/angular'
  } finally {
    rmSync(tempDir, { recursive: true, force: true })
  }
}

const builders = {
  nextjs: checkNextjs,
  nuxt: checkNuxt,
  sveltekit: checkSvelteKit,
  'aspnet-razor': checkAspNetRazor,
  astro: checkAstro,
  'cdn-html': checkCdnHtml,
  'tanstack-form': checkTanStackForm,
  'angular-signal-forms': checkAngularSignalForms,
}

export async function runExamplesCheck() {
  const failures = await checkNoExampleDepsInPublishedPackages()
  const exportsIndex = await buildPackageExportsIndex()
  const webTags = discoverRegisteredWebTags()
  const vite = await loadFrom('core', 'vite')

  const exampleNames = readdirSync(examplesDir)
    .filter(name => !name.startsWith('.') && statSync(resolve(examplesDir, name)).isDirectory())
    .sort()

  const results = []
  for (const name of exampleNames) {
    const dir = resolve(examplesDir, name)
    const { errors, umstackAliases } = checkImportsAndTags(dir, exportsIndex, webTags)
    if (errors.length) {
      failures.push(...errors)
      continue
    }
    const buildFn = builders[name]
    if (!buildFn) {
      failures.push(`examples/${name}: no build verifier registered in scripts/check-examples.mjs`)
      continue
    }
    try {
      const note = await buildFn(dir, vite, umstackAliases)
      results.push({ name, note })
    } catch (error) {
      failures.push(`examples/${name}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  return { results, failures }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { results, failures } = await runExamplesCheck()
  for (const { name, note } of results) {
    console.log(`✓ examples/${name}: ${note}`)
  }
  if (failures.length) {
    console.error(`\nExample verification failed (${failures.length}):\n${failures.map(item => `  - ${item}`).join('\n')}`)
    process.exitCode = 1
  } else {
    console.log(`\nVerified all ${results.length} framework examples.`)
  }
}
