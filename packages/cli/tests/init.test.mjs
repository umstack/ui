import assert from 'node:assert/strict'
import { existsSync, readFileSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { commit, createProject, read, run, snapshot, write } from './support/project.mjs'

const reactApp = { dependencies: { '@umstack/core': '^0.1.0', '@umstack/react': '^0.1.0', react: '^19.3.1', 'react-dom': '^19.3.1' } }
const vueApp = { dependencies: { '@umstack/core': '^0.1.0', '@umstack/vue': '^0.1.0', vue: '^3.5.47' } }
const themePath = 'src/styles/umstack-theme.css'
const cssImports = "@import '@umstack/core/css';\n@import './styles/umstack-theme.css';\n"
const scriptImports = "import '@umstack/core/css'\nimport './styles/umstack-theme.css'\n"

/** Runs init on a committed project with one entry file and returns the new text of that file. */
function initEntry(t, name, source, manifest = reactApp) {
  const root = commit(createProject(t, { 'package.json': manifest, [name]: source }))
  const result = run(root, 'init', '--write')
  assert.equal(result.status, 0, result.stderr)
  const text = read(root, name)
  const again = run(root, 'init', '--write', '--allow-dirty')
  assert.match(again.stdout, /Nothing to change/)
  assert.equal(read(root, name), text)
  return text
}

test('previews first, writes on request and changes nothing the second time', (t) => {
  const root = commit(createProject(t, { 'package.json': reactApp, 'src/main.tsx': "import { createRoot } from 'react-dom/client'\n" }))
  const before = snapshot(root)
  for (const options of [[], ['--write', '--dry-run']]) {
    const preview = run(root, 'init', ...options)
    assert.equal(preview.status, 0, preview.stderr)
    assert.match(preview.stdout, /would create src\/styles\/umstack-theme\.css[^]*would update src\/main\.tsx[^]*This was a preview/)
    assert.deepEqual(snapshot(root), before)
  }

  // Without the `#`, which starts a comment in a shell.
  assert.equal(run(root, 'init', '--write', '--accent', '2563EB').status, 0)
  assert.equal(read(root, 'src/main.tsx'), `${scriptImports}import { createRoot } from 'react-dom/client'\n`)
  assert.match(read(root, themePath), /--um-primary: #2563eb;/)

  const written = snapshot(root)
  assert.match(run(root, 'init', '--write', '--allow-dirty', '--accent', '#f00').stdout, /already exists[^]*Nothing to change/)
  assert.deepEqual(snapshot(root), written)
})

test('puts the imports after directives and keeps comments with their line', (t) => {
  for (const [source, expected] of [
    ["/* License */\n'use client'\n\nimport App from './App'\n", `/* License */\n'use client'\n\n${scriptImports}import App from './App'\n`],
    ["'use client'; import App from './App'\n", `'use client'; ${scriptImports}import App from './App'\n`],
    ["// @ts-expect-error no types\nimport old from 'old'\n", `${scriptImports}// @ts-expect-error no types\nimport old from 'old'\n`],
    ['import App from "./App";\r\nimport "./app.css";\r\n', 'import "@umstack/core/css";\r\nimport "./styles/umstack-theme.css";\r\nimport App from "./App";\r\nimport "./app.css";\r\n'],
    ["import App from './App'\nimport '@umstack/core/css'\nimport './app.css'\n", "import App from './App'\nimport '@umstack/core/css'\nimport './styles/umstack-theme.css'\nimport './app.css'\n"],
    ['', scriptImports],
  ]) assert.equal(initEntry(t, 'src/main.tsx', source), expected)
})

test('puts the imports of a stylesheet after @charset, layers and other imports', (t) => {
  for (const [source, expected] of [
    ['body { margin: 0; }\n', `${cssImports}body { margin: 0; }\n`],
    ['@charset "utf-8";\n@layer reset, base;\n@import url("https://example.com/a;b.css") layer(reset);\nbody {}\n',
      `@charset "utf-8";\n@layer reset, base;\n@import url("https://example.com/a;b.css") layer(reset);\n@import "@umstack/core/css";\n@import "./styles/umstack-theme.css";\nbody {}\n`],
    ["/* @import '@umstack/core/css'; */\nbody {}\n", `${cssImports}/* @import '@umstack/core/css'; */\nbody {}\n`],
  ]) assert.equal(initEntry(t, 'src/styles.css', source, vueApp), expected)
})

test('finds the entry of Next.js, React Router and Angular', (t) => {
  assert.match(initEntry(t, 'app/layout.tsx', "export default () => null\n"), /^import '@umstack\/core\/css'\nimport '\.\.\/styles\/umstack-theme\.css'\n/)
  assert.match(initEntry(t, 'app/root.tsx', "export default () => null\n"), /^import '@umstack\/core\/css'\n/)
  // Angular does not load styles that a script imports.
  const angular = { dependencies: { '@umstack/core': '^0.1.0', '@umstack/angular': '^0.1.0', '@angular/core': '^22.3.3', '@angular/common': '^22.3.3' } }
  const root = commit(createProject(t, { 'package.json': angular, 'src/main.ts': '', 'src/styles.css': '' }))
  assert.equal(run(root, 'init', '--write').status, 0)
  assert.equal(read(root, 'src/main.ts'), '')
  assert.equal(read(root, 'src/styles.css'), cssImports)
})

test('uses the file that already loads the styles', (t) => {
  const root = commit(createProject(t, {
    'package.json': reactApp,
    'src/main.tsx': "import { App } from './app'\n",
    'src/setup.ts': "import '@umstack/core/css'\n",
  }))
  assert.equal(run(root, 'init', '--write').status, 0)
  assert.equal(read(root, 'src/main.tsx'), "import { App } from './app'\n")
  assert.equal(read(root, 'src/setup.ts'), scriptImports)
})

test('explains the last step when no file can be changed safely', (t) => {
  for (const entry of ['src/styles.scss', 'index.html', 'src/routes/+layout.svelte']) {
    const root = commit(createProject(t, { 'package.json': reactApp, [entry]: '<p>text</p>\n' }))
    const result = run(root, 'init', '--write')
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /Load these in the file where your application starts[^]*@umstack\/core\/css\n +\S*styles\/umstack-theme\.css/)
    assert.equal(read(root, entry), '<p>text</p>\n')
  }
})

test('stops without changes when it could damage work', (t) => {
  const app = { 'package.json': reactApp, 'src/main.tsx': 'export {}\n' }
  const cases = [
    [{ ...app, 'src/main.tsx': 'const = 1\n' }, [], /src\/main\.tsx: This file could not be parsed/],
    [{ ...app, 'src/main.tsx': Buffer.from([0x2f, 0x2f, 0xff]) }, [], /src\/main\.tsx cannot be read: it is not UTF-8/],
    [{ ...app, 'package.json': '{ "name": ' }, [], /package\.json cannot be read/],
    [{ 'src/main.tsx': '' }, [], /There is no package\.json/],
    [app, ['--entry', '../outside.ts'], /Entry file not found/],
    [app, ['--theme-file', '../theme.css'], /The theme file must be in/],
    [app, ['--theme-file', 'src/theme.ts'], /must end with \.css/],
    [app, ['--entry', 'src/missing.ts'], /Entry file not found/],
    [app, ['--entry', 'package.json'], /init can change scripts and \.css files/],
    [app, ['--accent', 'red; body{display:none}'], /Invalid --accent color/],
    [app, ['--adapter', 'jquery'], /Unknown adapter: jquery/],
    [app, ['--wirte'], /Unknown option '--wirte'/],
  ]
  for (const [files, options, message] of cases) {
    const root = commit(createProject(t, files))
    const before = snapshot(root)
    const result = run(root, 'init', '--write', ...options)
    assert.equal(result.status, 1, options.join(' '))
    assert.match(result.stderr, message)
    assert.deepEqual(snapshot(root), before)
  }
})

test('does not follow a link out of the project', (t) => {
  const outside = createProject(t, { 'main.tsx': 'export {}\n' })
  const root = createProject(t, { 'package.json': reactApp })
  symlinkSync(outside, join(root, 'src'))
  const result = run(commit(root), 'init', '--write')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /must be in/)
  assert.deepEqual(snapshot(outside), { 'main.tsx': 'export {}\n' })

  // The theme lies inside, and only the detected entry leads out.
  const linkedEntry = createProject(t, { 'package.json': reactApp, 'src/app.ts': '' })
  symlinkSync(join(outside, 'main.tsx'), join(linkedEntry, 'src/main.tsx'))
  const entryResult = run(commit(linkedEntry), 'init', '--write', '--allow-dirty')
  assert.equal(entryResult.status, 1)
  assert.match(entryResult.stderr, /src\/main\.tsx leads out of/)
  assert.deepEqual(snapshot(outside), { 'main.tsx': 'export {}\n' })
})

test('reads a stylesheet with many comments quickly', (t) => {
  const css = `${'/**/ '.repeat(5000)}body {}\n`
  assert.equal(initEntry(t, 'src/styles.css', css, vueApp), `${cssImports}${css}`)
})

test('needs a committed entry file, but not a clean project', (t) => {
  const root = commit(createProject(t, { 'package.json': reactApp, 'src/main.tsx': 'export {}\n' }))
  write(root, { 'src/main.tsx': 'export const work = 1\n' })
  const dirty = run(root, 'init', '--write')
  assert.equal(dirty.status, 1)
  assert.match(dirty.stderr, /src\/main\.tsx has uncommitted changes/)
  assert.equal(existsSync(join(root, themePath)), false)

  assert.equal(run(commit(root), 'init', '--write').status, 0)

  const noGit = createProject(t, { 'package.json': reactApp, 'src/main.tsx': 'export {}\n' })
  assert.match(run(noGit, 'init', '--write').stderr, /not in a Git repository/)
  assert.equal(run(noGit, 'init', '--write', '--allow-dirty').status, 0)
})

test('the theme keeps text readable and names only tokens that exist', (t) => {
  const core = readFileSync(fileURLToPath(new URL('../../core/src/css/theme.css', import.meta.url)), 'utf8')
  for (const [accent, foreground] of [['#006fee', '#ffffff'], ['#facc15', '#000000'], ['#0f0', '#000000'], ['#111827', '#ffffff']]) {
    const root = createProject(t, { 'package.json': reactApp })
    assert.equal(run(root, 'init', '--write', `--accent=${accent}`).status, 0)
    const theme = read(root, 'styles/umstack-theme.css')
    assert.match(theme, new RegExp(`--um-primary-foreground: ${foreground};`), accent)
    for (const [, token] of theme.matchAll(/^\s*(--um-[\w-]+):/gm)) assert.ok(core.includes(`${token}:`), token)
    // Every step of the palette follows the accent, in both themes.
    for (const step of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]) assert.equal(theme.match(new RegExp(`--um-primary-${step}:`, 'g')).length, 2)
  }
})

test('names the packages to install with the package manager of the project', (t) => {
  const root = createProject(t, { 'package.json': { dependencies: { react: '^19.3.1' } }, 'yarn.lock': '' })
  assert.match(run(root, 'init').stdout, /yarn add @umstack\/core @umstack\/react 'react-dom@\^19\.3\.1'/)
})
