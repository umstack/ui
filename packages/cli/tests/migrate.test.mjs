import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const executable = fileURLToPath(new URL('../dist/index.js', import.meta.url))
const fixtures = fileURLToPath(new URL('./fixtures/migrate/', import.meta.url))

function directory(t) {
  const path = mkdtempSync(join(tmpdir(), 'umstack-migrate-test-'))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  return path
}

function write(root, files) {
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), content)
  }
}

function git(root, ...args) {
  const result = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd: root, encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
}

/** A consumer repository with everything committed. */
function repository(t, files = {}) {
  const root = directory(t)
  write(root, files)
  return commit(root)
}

function commit(root) {
  git(root, 'init', '--quiet')
  git(root, 'add', '--all')
  git(root, 'commit', '--quiet', '--allow-empty', '--message', 'start')
  return root
}

function run(root, ...args) {
  const result = spawnSync(process.execPath, [executable, 'migrate', ...args], { cwd: root, encoding: 'utf8', timeout: 20_000 })
  assert.ifError(result.error)
  return result
}

function snapshot(root) {
  return Object.fromEntries(readdirSync(root, { recursive: true })
    .filter((path) => !path.startsWith('.git') && statSync(join(root, path)).isFile())
    .sort()
    .map((path) => [path, readFileSync(join(root, path), 'utf8')]))
}

/** Migrates one file in place and returns its new text and the command output. */
function migrateOne(t, name, source) {
  const root = repository(t, { [name]: source })
  const result = run(root, '--write')
  assert.equal(result.status, 0, result.stderr)
  return { text: readFileSync(join(root, name), 'utf8'), output: result.stdout }
}

test('previews by default, writes on request, and changes nothing the second time', (t) => {
  const root = directory(t)
  cpSync(join(fixtures, 'before'), root, { recursive: true })
  commit(root)
  const before = snapshot(root)

  const preview = run(root)
  assert.equal(preview.status, 0, preview.stderr)
  assert.match(preview.stdout, /components\/counter\.tsx \(remix-component-props\)/)
  assert.match(preview.stdout, /9 - export function Counter\(handle: Handle, props: CounterProps\) \{\n\s+\+ export function Counter\(handle: Handle<\{ setup: CounterProps \}>\) \{/)
  assert.match(preview.stdout, /5 files would change, 0 places to check by hand/)
  assert.deepEqual(snapshot(root), before)

  const written = run(root, '--write')
  assert.equal(written.status, 0, written.stderr)
  assert.match(written.stdout, /5 files changed/)
  const after = snapshot(root)
  assert.deepEqual(after, snapshot(join(fixtures, 'after')))

  const again = run(root, '--write', '--allow-dirty')
  assert.equal(again.status, 0, again.stderr)
  assert.match(again.stdout, /0 files changed, 0 places/)
  assert.deepEqual(snapshot(root), after)
})

const oldInput = "import { Input } from '@umstack/react'\nexport const City = () => <Input value=\"Kyiv\" />\n"

test('--write refuses to touch a repository with uncommitted work unless told to', (t) => {
  const root = repository(t, { 'city.tsx': oldInput })
  writeFileSync(join(root, 'draft.txt'), 'not committed')

  const refused = run(root, '--write')
  assert.equal(refused.status, 1)
  assert.match(refused.stderr, /uncommitted changes\. No files were changed/)
  assert.equal(readFileSync(join(root, 'city.tsx'), 'utf8'), oldInput)
  assert.equal(run(root).status, 0, 'a preview is always allowed')

  assert.equal(run(root, '--write', '--allow-dirty').status, 0)
  assert.match(readFileSync(join(root, 'city.tsx'), 'utf8'), /defaultValue="Kyiv"/)
})

test('--write from a subdirectory still sees uncommitted work elsewhere in the repository', (t) => {
  const root = repository(t, { 'app/city.tsx': oldInput, 'notes.txt': 'one' })
  writeFileSync(join(root, 'notes.txt'), 'two')
  assert.equal(run(join(root, 'app'), '--write').status, 1)
  assert.equal(run(root, 'app', '--write').status, 1)
})

test('--write outside Git needs --allow-dirty and skips installed and built files', (t) => {
  const root = directory(t)
  write(root, { 'city.tsx': oldInput, 'node_modules/pkg/city.tsx': oldInput, 'dist/city.tsx': oldInput })

  const refused = run(root, '--write')
  assert.equal(refused.status, 1)
  assert.match(refused.stderr, /not in a Git repository/)
  assert.equal(run(root, '--write', '--allow-dirty').status, 0)
  assert.match(readFileSync(join(root, 'city.tsx'), 'utf8'), /defaultValue/)
  assert.equal(readFileSync(join(root, 'node_modules/pkg/city.tsx'), 'utf8'), oldInput)
  assert.equal(readFileSync(join(root, 'dist/city.tsx'), 'utf8'), oldInput)
})

test('leaves ignored files, links, and files outside the chosen directory alone', (t) => {
  const outside = directory(t)
  write(outside, { 'linked.tsx': oldInput })
  const root = directory(t)
  write(root, { '.gitignore': 'generated/\n', 'generated/city.tsx': oldInput, 'app/city.tsx': oldInput, 'other/city.tsx': oldInput })
  symlinkSync(join(outside, 'linked.tsx'), join(root, 'app/linked.tsx'))
  commit(root)

  const result = run(root, 'app', '--write')
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /1 file changed/)
  assert.match(readFileSync(join(root, 'app/city.tsx'), 'utf8'), /defaultValue/)
  for (const path of [join(root, 'generated/city.tsx'), join(root, 'other/city.tsx'), join(outside, 'linked.tsx')]) {
    assert.equal(readFileSync(path, 'utf8'), oldInput)
  }
})

test('reports a file it cannot parse and still migrates the others', (t) => {
  const broken = "import { Input } from '@umstack/react'\nexport const City = () => <Input value= />\n"
  const root = repository(t, { 'broken.tsx': broken, 'city.tsx': oldInput })
  const result = run(root, '--write')

  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /broken\.tsx:2 \(input-default-value\)\n\s+This file could not be parsed/)
  assert.equal(readFileSync(join(root, 'broken.tsx'), 'utf8'), broken)
  assert.match(readFileSync(join(root, 'city.tsx'), 'utf8'), /defaultValue/)
})

test('keeps Windows line endings and a byte order mark', (t) => {
  const source = "\uFEFFimport type { Handle } from '@remix-run/component';\r\nexport function Row(handle: Handle, setup: string) {\r\n  return () => <li>{setup}</li>;\r\n}\r\n"
  const { text } = migrateOne(t, 'row.tsx', source)
  assert.equal(text, "\uFEFFimport type { Handle } from '@remix-run/component';\r\nexport function Row(handle: Handle<{ setup: string }>) {\r\n  let { setup } = handle.props;\r\n  return () => <li>{setup}</li>;\r\n}\r\n")
})

test('does not rewrite a file that is not valid UTF-8', (t) => {
  const bytes = Buffer.concat([Buffer.from(oldInput), Buffer.from([0x2f, 0x2f, 0xff, 0x0a])])
  const root = repository(t, { 'city.tsx': bytes })
  assert.equal(run(root, '--write').status, 0)
  assert.deepEqual(readFileSync(join(root, 'city.tsx')), bytes)
})

test('--only and --list select migrations; wrong options fail without changes', (t) => {
  const root = repository(t, { 'city.tsx': oldInput })

  const list = run(root, '--list')
  assert.equal(list.status, 0)
  assert.match(list.stdout, /remix-component-props[^]*input-default-value/)
  assert.match(run(root, '--only', 'remix-component-props').stdout, /0 files would change/)
  assert.match(run(root, '--only=input-default-value').stdout, /1 file would change/)

  for (const [args, message] of [
    [['--only', 'nope'], /Unknown migration: nope/],
    [['--only'], /Missing value for --only/],
    [['--wirte'], /Unknown option: --wirte/],
    [['missing'], /Not a directory: missing/],
    [['.', '.'], /one directory at a time/],
  ]) {
    const result = run(root, '--write', ...args)
    assert.equal(result.status, 1)
    assert.match(result.stderr, message)
  }
  assert.equal(readFileSync(join(root, 'city.tsx'), 'utf8'), oldInput)
})

for (const [reason, element, extra = ''] of [
  ['a value that is not a literal', '<Input value={name} />'],
  ['props that are spread', '<Input value="Kyiv" {...rest} />'],
  ['both value and defaultValue', '<Input value="Kyiv" defaultValue="Lviv" />'],
  ['a local component with the same name', '<Input value="Kyiv" />', 'function other() { const Input = String; return Input }\n'],
]) {
  test(`Input with ${reason} is reported and not changed`, (t) => {
    const source = `import { Input } from '@umstack/react'\n${extra}export const City = ({ name, ...rest }) => ${element}\n`
    const { text, output } = migrateOne(t, 'city.tsx', source)
    assert.equal(text, source)
    assert.match(output, /city\.tsx:\d \(input-default-value\)/)
    assert.match(output, /1 place to check by hand/)
  })
}

test('Angular templates are reported, not changed', (t) => {
  const files = {
    'city.html': '<um-inp value="Kyiv" />\n<um-inp value="Lviv" (valueChange)="save($event > 1)" />\n<um-inp [(value)]="city" />\n<um-inp [value]="city" [label]="a > b" />\n',
    'city.ts': "import { UmInput } from '@umstack/angular'\n@Component({ imports: [UmInput], template: `<um-inp value=\"Kyiv\" />` })\nexport class City {}\n",
  }
  const root = repository(t, files)
  const result = run(root, '--write')
  assert.equal(result.status, 0, result.stderr)
  for (const place of ['city.html:1', 'city.html:4', 'city.ts:2']) assert.ok(result.stdout.includes(`${place} `), place)
  assert.match(result.stdout, /0 files changed, 3 places/)
  assert.deepEqual(snapshot(root), files)
})

const remix = "import type { Handle } from '@remix-run/component'\n"
for (const [reason, source] of [
  ['spread render props next to setup', 'export function Row(handle: Handle, setup: string) {\n  return (props: { id: string }) => <li {...props}>{setup}</li>\n}\n'],
  ['rest render props next to setup', 'export function Row(handle: Handle, setup: string) {\n  return ({ id, ...rest }: { id: string }) => <li {...rest}>{setup}</li>\n}\n'],
  ['a render function returned by name', 'export function Row(handle: Handle, setup: string) {\n  const render = () => <li>{setup}</li>\n  return render\n}\n'],
  ['an untyped setup', 'export function Row(handle: Handle, setup = 1) {\n  return () => <li>{setup}</li>\n}\n'],
  ['comments between parameters', 'export function Row(handle: Handle, /* text */ setup: string) {\n  return () => <li>{setup}</li>\n}\n'],
  ['context in the first type argument', 'export function Row(handle: Handle<{ dark: boolean }>) {\n  handle.context.set({ dark: true })\n  return () => <li />\n}\n'],
  ['no component name', 'export default (handle: Handle, setup: string) => {\n  return () => <li>{setup}</li>\n}\n'],
]) {
  test(`a Remix component with ${reason} is reported and not changed`, (t) => {
    const { text, output } = migrateOne(t, 'row.tsx', remix + source)
    assert.equal(text, remix + source)
    assert.match(output, /row\.tsx:2 \(remix-component-props\)\n\s+(?:Row|This component) uses the Remix 0\.x signature/)
  })
}

test('a render body on its own line keeps returning its value', (t) => {
  const { text } = migrateOne(t, 'row.tsx', `${remix}export function Row(handle: Handle) {\n  return ({ id }: { id: string }) =>\n    <li>{id}</li>\n}\n`)
  assert.equal(text, `${remix}export function Row(handle: Handle<{ id: string }>) {\n  return () => {\n    let { id } = handle.props\n    return (\n    <li>{id}</li>)\n  }\n}\n`)
})

test('asks for the runtime upgrade when the application is still on Remix 0.x', (t) => {
  const manifest = '{\n  "dependencies": { "@remix-run/component": "^0.7.0" }\n}\n'
  const { text, output } = migrateOne(t, 'package.json', manifest)
  assert.equal(text, manifest)
  assert.match(output, /package\.json:2 \(remix-component-props\)\n\s+Upgrade @remix-run\/component to the 1\.x version/)
})

test('preserves UTF-16 offsets after multi-byte Unicode and emoji characters', (t) => {
  const inputSource = "// Привіт 🚀 Київ\nimport { Input } from '@umstack/react'\nexport const City = () => <Input label=\"Місто 🏙️\" value=\"Київ\" />\n"
  const migratedInput = migrateOne(t, 'city.tsx', inputSource)
  assert.equal(
    migratedInput.text,
    "// Привіт 🚀 Київ\nimport { Input } from '@umstack/react'\nexport const City = () => <Input label=\"Місто 🏙️\" defaultValue=\"Київ\" />\n",
  )

  const broken = "// Привіт 🚀\nimport { Input } from '@umstack/react'\n// Ще один рядок 🎉\nexport const City = () => <Input value= />\n"
  const brokenResult = migrateOne(t, 'broken.tsx', broken)
  assert.equal(brokenResult.text, broken)
  assert.match(brokenResult.output, /broken\.tsx:4 \(input-default-value\)\n\s+This file could not be parsed/)
})

test('handles parenthesized arrow render bodies and block directives', (t) => {
  const parenthesized = `${remix}export function Card(handle: Handle) {\n  return ({ title }: { title: string }) => (\n    <section>{title}</section>\n  )\n}\n`
  assert.equal(
    migrateOne(t, 'card.tsx', parenthesized).text,
    `${remix}export function Card(handle: Handle<{ title: string }>) {\n  return () => {\n    let { title } = handle.props\n    return (\n    <section>{title}</section>\n  )\n  }\n}\n`,
  )

  const withDirectives = "import type { Handle } from '@remix-run/component';\nexport function StrictRow(handle: Handle, setup: string) {\n  'use strict';\n  return ({ id }: { id: string }) => {\n    'use strict';\n    return <li>{setup}:{id}</li>;\n  };\n}\n"
  assert.equal(
    migrateOne(t, 'strict-row.tsx', withDirectives).text,
    "import type { Handle } from '@remix-run/component';\nexport function StrictRow(handle: Handle<{ id: string } & { setup: string }>) {\n  'use strict';\n  let { setup } = handle.props;\n  return () => {\n    'use strict';\n    let { id } = handle.props;\n    return <li>{setup}:{id}</li>;\n  };\n}\n",
  )
})

test('parses angle-bracket type assertions in plain .ts files without JSX', (t) => {
  const source = `${remix}export function Text(handle: Handle, setup: unknown) {\n  const label = <string>setup\n  return () => label\n}\n`
  assert.equal(
    migrateOne(t, 'text.ts', source).text,
    `${remix}export function Text(handle: Handle<{ setup: unknown }>) {\n  let { setup } = handle.props\n  const label = <string>setup\n  return () => label\n}\n`,
  )
})
