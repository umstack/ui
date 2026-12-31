import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { extractComponents, FRAMEWORK_IDS } from '../props-manifest.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const generator = resolve(root, 'scripts/generate-props-manifest.mjs')
const manifest = JSON.parse(await readFile(resolve(root, 'docs/props-manifest.json'), 'utf8'))
const bySlug = new Map(manifest.components.map(component => [component.slug, component]))
const info = (slug, framework) => bySlug.get(slug).frameworks[framework]
const prop = (slug, framework, name) => info(slug, framework).props.find(p => p.name === name)
const names = (slug, framework) => info(slug, framework).props.map(p => p.name)

const folder = await mkdtemp(join(tmpdir(), 'umstack-props-'))
after(() => rm(folder, { recursive: true, force: true }))

/** Extract one component written for a test. */
async function extract(framework, file, source, exportName = 'Sample', tagName) {
  const path = join(folder, file)
  await writeFile(path, source)
  const { results: [result] } = extractComponents(root, framework, [{ exportName, file: path, path, tagName }])
  return { ...result, prop: name => result.props.find(p => p.name === name) }
}

test('--check accepts the committed list and refuses a stale or missing one', async () => {
  const staleFile = join(folder, 'props-manifest.json')
  await writeFile(staleFile, '{"stale":true}\n')
  const run = (...args) => new Promise(done => {
    execFile(process.execPath, [generator, '--check', ...args], { cwd: root }, (error, _stdout, stderr) => done({ status: error?.code ?? 0, stderr }))
  })
  const [current, stale, missing] = await Promise.all([run(), run('--out', staleFile), run('--out', join(folder, 'missing.json'))])
  assert.equal(current.status, 0, current.stderr)
  assert.equal(stale.status, 1)
  assert.match(stale.stderr, /out of date/)
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /Missing props manifest/)
})

test('every component is listed for every framework that exports it', () => {
  assert.deepEqual(Object.keys(manifest.frameworks), FRAMEWORK_IDS)
  for (const component of manifest.components) {
    assert.deepEqual(Object.keys(component.frameworks).sort(), [...FRAMEWORK_IDS].sort(), component.slug)
  }
})

test('reads Omit, generics, unions, intersections and inline objects of a function component', async () => {
  const sample = await extract('react', 'function.tsx', `
    type Tone = 'warm' | 'cold'
    interface Base { tone?: Tone; size: number; hidden?: boolean }
    interface List<T> { items: T[]; format?: (item: T) => string | undefined }
    type Mode = { mode: 'one'; value: string } | { mode: 'many'; values: string[] }
    export type SampleProps = Omit<Base, 'hidden'> & List<{ id: string }> & Mode & { label: string; hint?: string; onPick?(id: string): void }
    export function Sample({ tone = 'warm', size, ...rest }: SampleProps) { void tone; void size; void rest; return null }
  `)
  assert.deepEqual(sample.props.map(p => p.name), ['format', 'hint', 'items', 'label', 'mode', 'onPick', 'size', 'tone', 'value', 'values'])
  assert.deepEqual(sample.prop('tone'), { name: 'tone', type: 'Tone', required: false, values: ['warm', 'cold'], defaultValue: "'warm'" })
  assert.deepEqual(sample.prop('mode').values, ['one', 'many'])
  assert.equal(sample.prop('size').required, true)
  assert.equal(sample.prop('value').required, false, 'only one member of the union has it')
  assert.equal(sample.prop('items').type, '{ id: string; }[]')
  assert.equal(sample.prop('format').type, '(item: { id: string; }) => string | undefined')
  assert.deepEqual(sample.events, ['onPick'])
})

test('reads Vue props, models, emits and slots', async () => {
  const sample = await extract('vue', 'Sample.vue', `<script setup lang="ts">
    const model = defineModel<string>({ default: '' })
    const props = withDefaults(defineProps<{ title: string; description?: string; page?: number; size?: 'sm' | 'lg' }>(), { size: 'sm' })
    const emit = defineEmits<{ 'update:page': [page: number]; close: [] }>()
    void model; void props; void emit
    </script>
    <template><div v-if="true"><slot name="icon" /><span><slot /></span></div></template>`)
  assert.deepEqual(sample.props.map(p => p.name), ['description', 'modelValue', 'page', 'size', 'title'])
  assert.deepEqual(sample.prop('modelValue'), { name: 'modelValue', type: 'string', required: false, defaultValue: "''", bindable: true })
  assert.equal(sample.prop('page').bindable, true)
  assert.equal(sample.prop('size').defaultValue, "'sm'")
  assert.deepEqual(sample.events, ['close', 'update:modelValue', 'update:page'])
  assert.deepEqual(sample.slots, ['default', 'icon'])
})

test('reads Svelte props, bindable marks and snippets', async () => {
  const sample = await extract('svelte', 'Sample.svelte', `<script lang="ts">
    interface Props { title: string; value?: string; onClose?: () => void }
    let { title, value = $bindable('x'), onClose }: Props = $props()
  </script>
  <button onclick={onClose}>{title}{value}</button>`)
  assert.deepEqual(sample.prop('value'), { name: 'value', type: 'string', required: false, defaultValue: "'x'", bindable: true })
  assert.equal(sample.prop('title').required, true)
  assert.deepEqual(sample.events, ['onClose'])
})

test('reads inherited Web Component attributes and events sent through a helper method', async () => {
  const sample = await extract('web', 'element.ts', `
    const shared = ['label'] as const
    class Base extends HTMLElement {
      static observedAttributes = [...shared, 'open']
    }
    export class Sample extends Base {
      static override observedAttributes = [...Base.observedAttributes, 'name']
      items: string[] = []
      get size() { return 1 }
      private secret = ''
      connectedCallback() { this.secret = this.getAttribute('empty-content') ?? '' }
      open() { void this.secret }
    }
  `, 'Sample', 'um-sample')
  assert.deepEqual(sample.props.map(p => p.name), ['empty-content', 'items', 'label', 'name', 'open'])
  assert.equal(sample.prop('items').property, true)
  assert.deepEqual(info('money-field', 'web').events, ['um-currency-change', 'um-value-change'])
})

test('finds Web attributes that the element reads through its own methods, loops and shared functions', async () => {
  const sample = await extract('web', 'reads.ts', `
    const read = (element: Element, name: string) => element.getAttribute(name)
    export class Sample extends HTMLElement {
      private initial(name: string) { return this.getAttribute(name) ?? this.getAttribute(\`default-\${name}\`) }
      connectedCallback() {
        this.initial('view')
        read(this, 'min-rows')
        for (const [source, target] of [['caption', 'title']] as const) this.setAttribute(target, this.getAttribute(source) ?? '')
        for (const [name] of Object.entries({ placement: 'top' })) this.hasAttribute(name)
      }
    }
  `, 'Sample', 'um-sample')
  assert.deepEqual(sample.props.map(p => p.name), ['caption', 'default-view', 'min-rows', 'placement', 'view'])
  assert.ok(names('tree-view', 'web').includes('default-expanded-keys'))
  assert.deepEqual(prop('diff-viewer', 'web', 'default-view').values, ['split', 'unified'])
  assert.ok(names('listbox', 'web').includes('default-selected-keys'))
})

// An empty or partial list would tell an agent that valid props do not exist.
for (const [reason, framework, file, source, expected] of [
  ['a type that does not exist', 'react', 'missing.tsx', 'export function Sample(props: MissingProps) { void props; return null }', /MissingProps/],
  ['an import that does not resolve', 'react', 'import.tsx', "import type { P } from './nowhere.js'\nexport function Sample(props: P) { void props; return null }", /nowhere/],
  ['a component without a props type', 'react', 'any.tsx', 'export function Sample(props) { return props }', /did not resolve/],
  ['an export that is not a component', 'react', 'constant.tsx', 'export const Sample = 1', /not a function component/],
  ['a name that the file does not export', 'react', 'other.tsx', 'export function Other() { return null }', /not exported/],
  ['runtime Vue props', 'vue', 'Runtime.vue', '<script setup lang="ts">defineProps({ title: String })</script><template><p /></template>', /no type argument/],
  ['untyped Svelte props', 'svelte', 'Untyped.svelte', '<script lang="ts">let { title } = $props()</script>{title}', /no type/],
  ['an unregistered element', 'web', 'unregistered.ts', 'export class Sample extends HTMLElement {}', /not registered/],
  ['attributes computed at run time', 'web', 'computed.ts', 'const names = () => ["a"]\nexport class Sample extends HTMLElement { static observedAttributes = [...names()] }', /not a list of strings/, 'um-sample'],
  ['an attribute name that is only known at run time', 'web', 'unknown.ts', 'export class Sample extends HTMLElement { connectedCallback() { this.getAttribute(document.title) } }', /cannot be read/, 'um-sample'],
]) {
  test(`fails for ${reason} instead of writing an incomplete list`, async () => {
    const tag = framework === 'web' && !file.startsWith('unregistered') ? 'um-sample' : undefined
    await assert.rejects(extract(framework, file, source, 'Sample', tag), expected)
  })
}

test('keeps the props that a text search lost', () => {
  assert.deepEqual(names('stat', 'vue').filter(name => ['description', 'label', 'trend', 'value'].includes(name)), ['description', 'label', 'trend', 'value'])
  assert.ok(names('empty-state', 'svelte').includes('title'))
  assert.ok(names('button', 'react').includes('target'))
  assert.ok(names('date-picker', 'web').includes('min') && names('date-picker', 'web').includes('visible-months'))
  assert.ok(names('table-body', 'web').includes('empty-content'))
})

test('Remix props say whether they belong in setup', () => {
  assert.equal(prop('button', 'remix', 'variant').stage, 'setup')
  assert.equal(prop('button', 'remix', 'disabled').stage, 'render')
  assert.equal(prop('modal', 'remix', 'backdrop').stage, 'both')
  assert.equal(prop('pagination', 'remix', 'total').required, true, 'optional in setup, required as a prop')
})

test('Angular entries use public names: selectors, aliases, required inputs and model outputs', () => {
  assert.equal(info('button', 'angular').tagName, 'um-btn')
  assert.ok(names('button', 'angular').includes('aria-label') && !names('button', 'angular').includes('ariaLabel'))
  assert.equal(prop('modal', 'angular', 'open').bindable, true)
  assert.ok(info('modal', 'angular').events.includes('openChange'))
  assert.equal(info('timeline', 'angular').tagName, 'ol[um-timeline]')
})

test('Web attributes take their values from the adapters, and events belong to the element that sends them', () => {
  assert.deepEqual(prop('button', 'web', 'variant').values, manifest.types.ButtonVariant)
  assert.equal(prop('button', 'web', 'full-width').type, 'boolean')
  assert.deepEqual(info('table-column', 'web').events, ['um-sort'])
  assert.equal(info('table-body', 'web').events, undefined)
  assert.ok(!names('modal', 'web').includes('headingId'), 'read-only getters are not props')
})

test('whole HTML interfaces are named once and not repeated for each component', () => {
  const { native, props } = info('calendar', 'svelte')
  assert.ok(native.from.includes('HTMLAttributes'))
  assert.deepEqual(native.without, ['children'])
  assert.ok(manifest.nativeAttributes.svelte.HTMLAttributes.includes('id'))
  assert.ok(!props.some(p => p.name === 'id'))
})
