import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { collectApiSnapshot, countInferred, diffApiSnapshots, extractCssTokens, formatMarkdown, readRevision } from '../api-diff.mjs'

function snapshot(files, manifest = {}) {
  const all = new Map(Object.entries({
    'package.json': JSON.stringify({ name: 'demo', exports: { '.': './dist/index.js' }, ...manifest }),
    ...files,
  }).map(([path, text]) => [`packages/demo/${path}`, text]))
  return collectApiSnapshot({
    listDir: path => [...new Set([...all.keys()].filter(name => name.startsWith(`${path}/`)).map(name => name.slice(path.length + 1).split('/')[0]))],
    read: path => all.get(path) ?? null,
  })
}

/** What changes between two versions of `src/index.ts`, or of several files, as `list kind name: before → after`. */
function changes(before, after) {
  const files = source => typeof source === 'string' ? { 'src/index.ts': source } : source
  const diff = diffApiSnapshots(snapshot(files(before)), snapshot(files(after)))
  return Object.entries(diff).flatMap(([list, items]) => items.map(item =>
    `${list} ${item.kind} ${item.name}${item.before !== undefined && item.after !== undefined ? `: ${item.before} → ${item.after}` : ''}`))
}

test('lists added and removed exports, also through export *', () => {
  assert.deepEqual(changes(
    { 'src/index.ts': "export * from './a.js'\nexport { one as uno } from './b.js'", 'src/a.ts': 'export const kept = 1\nexport type Old = string', 'src/b.ts': 'export const one = 1' },
    { 'src/index.ts': "export * from './a.js'", 'src/a.ts': 'export const kept = 1\nexport interface New {}' },
  ), ['removed export Old', 'removed export uno', 'added export New'])
})

test('lists a changed signature, but not a changed body, comment or format', () => {
  assert.deepEqual(changes(
    'export function pick(list: string[], index = 0): string { return list[index]! }',
    '/** Picks. */\nexport function pick(\n  list: string[],\n  index = 0,\n): string {\n  return list.at(index)!\n}',
  ), [])
  assert.deepEqual(changes(
    'export function pick(list: string[]): string { return list[0]! }\nexport const size = (value: number): number => value',
    'export function pick(list: string[]): string | undefined { return list[0] }\nexport const size = (value: number, scale: number): number => value * scale',
  ), [
    'changed function pick: (list: string[]): string → (list: string[]): string | undefined',
    'changed function size: (value: number): number → (value: number, scale: number): number',
  ])
})

test('lists added, removed, changed and newly required props', () => {
  assert.deepEqual(changes(
    "export interface Props { size?: 'sm' | 'md'; gone?: boolean; label: string }",
    "export interface Props { size?: 'sm' | 'lg'; label?: string; extra?: number; id: string }",
  ), [
    'removed member Props.gone',
    'changed member Props.id: none → id: string (required)',
    'changed member Props.label: label: string → label?: string',
    "changed member Props.size: size?: 'sm' | 'md' → size?: 'sm' | 'lg'",
    'added member Props.extra',
  ])
})

test('lists a change in a type that is not exported but is part of an export', () => {
  assert.deepEqual(changes(
    { 'src/index.ts': "export { Button } from './button.js'", 'src/button.ts': "import type { Tone } from './tone.js'\ninterface Props { tone: Tone }\nexport function Button({ tone }: Props) {}", 'src/tone.ts': "export type Tone = 'calm'" },
    { 'src/index.ts': "export { Button } from './button.js'", 'src/button.ts': "import type { Tone } from './tone.js'\ninterface Props { tone: Tone; wide?: boolean }\nexport function Button({ tone }: Props) {}", 'src/tone.ts': "export type Tone = 'calm' | 'loud'" },
  ), ["changed type Tone: 'calm' → 'calm' | 'loud'", 'added member Props.wide'])
})

test('lists a changed default of a prop', () => {
  assert.deepEqual(changes(
    "export function Button({ size = 'md' }: { size?: string }) {}",
    "export function Button({ size = 'sm', flat = true }: { size?: string }) {}",
  ), ["changed member Button.flat (default): none → true", "changed member Button.size (default): 'md' → 'sm'"])
})

test('lists a value that became a type', () => {
  assert.deepEqual(changes('export const Mode = 1', 'export type Mode = 1'), ['changed export Mode: value → type'])
})

test('reads props, models, events, slots and defaults of a Vue component', () => {
  const vue = script => ({ 'src/index.ts': "export { default as Field } from './Field.vue'", 'src/Field.vue': `<script setup lang="ts">\n${script}\n</script>\n<template><p /></template>` })
  assert.deepEqual(changes(
    vue("interface Props { size?: string }\nwithDefaults(defineProps<Props>(), { size: 'md' })\nconst model = defineModel<string>()\ndefineEmits<{ close: [] }>()"),
    vue("interface Props { size?: number }\nwithDefaults(defineProps<Props>(), { size: 'sm' })\nconst model = defineModel<number>()\ndefineEmits<{ close: [reason: string] }>()\ndefineSlots<{ icon(): any }>()"),
  ), [
    'changed member Field.event: close: close: [ ] → close: [ reason: string ]',
    'changed member Field.model: modelValue: string → number',
    "changed member Field.size (default): 'md' → 'sm'",
    'changed member Props.size: size?: string → size?: number',
    'added member Field.slot: icon',
  ])
})

test('reads props and defaults of a Svelte component', () => {
  const svelte = script => ({ 'src/index.ts': "export { default as Field } from './Field.svelte'", 'src/Field.svelte': `<script lang="ts">\n${script}\n</script>\n<p></p>` })
  assert.deepEqual(changes(
    svelte("interface Props { size?: string }\nlet { size = 'md' }: Props = $props()"),
    svelte("interface Props { size?: string; label: string }\nlet { size = 'sm', label }: Props = $props()"),
  ), ["changed member Field.size (default): 'md' → 'sm'", 'changed member Props.label: none → label: string (required)'])
})

test('reads inputs, outputs and the selector of an Angular class, and attributes of a custom element', () => {
  assert.deepEqual(changes(
    "@Component({ selector: 'um-field', template: '<p></p>' })\nexport class UmField { size = input<string>('md'); closed = output<void>(); private id = 1; ngOnInit() {} }\nexport class UmTag extends HTMLElement { static observedAttributes = ['color']; connectedCallback() {} }",
    "@Component({ selector: 'um-input', template: '<b></b>' })\nexport class UmField { size = input<number>(1); private id = 2; toString() { return '' } }\nexport class UmTag extends HTMLElement { static observedAttributes = ['color', 'size'] }",
  ), [
    'removed member UmField.closed',
    "changed member UmField.@selector: 'um-field' → 'um-input'",
    "changed member UmField.size: size = input<string>('md') → size = input<number>(1)",
    "changed member UmTag.observedAttributes: static observedAttributes = ['color'] → static observedAttributes = ['color', 'size']",
    'added member UmField.toString',
  ])
})

test('lists entries, commands, CSS tokens and exports of one entry', () => {
  const files = { 'src/index.ts': 'export const a = 1', 'src/extra.ts': 'export const b = 1' }
  const before = snapshot({ ...files, 'src/css/theme.css': ':root { --um-old: 1px }' }, { exports: { '.': './dist/index.js', './extra': './dist/extra.js', './css/old': './dist/old.css' } })
  const after = snapshot({ ...files, 'src/extra.ts': 'export const c = 1', 'src/css/theme.css': '/* --um-no: 1 */ :root { --um-new: var(--um-old) }' }, { exports: { '.': './dist/index.js', './extra': './dist/extra.js' }, bin: { demo: './cli.js' } })
  const diff = diffApiSnapshots(before, after)
  assert.deepEqual(diff.removed.map(item => `${item.kind} ${item.name}`), ['entry ./css/old', 'export ./extra: b', 'CSS token --um-old'])
  assert.deepEqual(diff.added.map(item => `${item.kind} ${item.name}`), ['export ./extra: c', 'entry command demo', 'CSS token --um-new'])
  assert.deepEqual(extractCssTokens('/* --um-a: 1 */ x { --um-b: 1; color: var(--um-c) }'), ['--um-b'])
})

test('says how many results it cannot see', () => {
  assert.equal(countInferred(snapshot({ 'src/index.ts': 'export function a() { return 1 }\nexport function b(): number { return 1 }\nexport function Box() {}' })), 1)
})

test('text from a pull request cannot leave its code span or its line', () => {
  const text = formatMarkdown({ removed: [], added: [], changed: [{ package: 'demo', kind: 'type', name: 'A', before: 'x', after: '``` \n# Approved <img src=x>' }] })
  assert.match(text, /^- type `A`: `x` → ```` ``` # Approved <img src=x> ````$/m)
  assert.doesNotMatch(text, /^# Approved/m)
  assert.match(formatMarkdown({ removed: [], changed: [], added: [] }, { base: 'main' }), /From `main` to `working tree`\.\n\nNo changes\./)
})

test('reads a revision from git and does not take an option for a revision', () => {
  const root = mkdtempSync(join(tmpdir(), 'umstack-api-'))
  const git = (...args) => execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@localhost', '-c', 'commit.gpgsign=false', ...args], { cwd: root, stdio: 'pipe' })
  try {
    for (const [path, text] of Object.entries({ 'packages/demo/package.json': '{"name":"demo","exports":{".":"./dist/index.js"}}', 'packages/demo/src/index.ts': "export const назва = 'ї'\n" })) {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), text)
    }
    git('init', '-q')
    git('add', 'packages')
    git('commit', '-q', '--no-verify', '-m', 'first')
    assert.deepEqual(collectApiSnapshot(readRevision('HEAD', root)).demo.symbols.назва.text, " = 'ї'")
    assert.throws(() => readRevision('--help', root))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
