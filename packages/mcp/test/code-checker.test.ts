import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { checkCode } from '../dist/tools.js'
import type { CodeIssue, FrameworkId, PropsManifest } from '../dist/tools.js'

const root = new URL('../../../', import.meta.url)
const manifest: PropsManifest = JSON.parse(await readFile(new URL('docs/props-manifest.json', root), 'utf8'))
const issues = (code: string, framework: FrameworkId) => checkCode(code, framework, manifest).issues
const rules = (code: string, framework: FrameworkId) => issues(code, framework).map(issue => issue.rule)
const clean = (code: string, framework: FrameworkId) => assert.deepEqual(issues(code, framework), [], code)

const headings: Record<string, FrameworkId> = {
  'Web Components': 'web', Remix: 'remix', React: 'react', Vue: 'vue', Svelte: 'svelte', Solid: 'solid', Angular: 'angular',
}

test('every example of the component guides is accepted, and a wrong prop on it is found', async () => {
  const problems: string[] = []
  let examples = 0
  for (const slug of await readdir(new URL('docs/components/', root))) {
    const component = manifest.components.find(entry => entry.slug === slug)
    if (!component) continue
    const guide = await readFile(new URL(`docs/components/${slug}/AGENTS.md`, root), 'utf8')
    for (const section of guide.split(/^## /m)) {
      const framework = headings[section.split('\n')[0]!.trim()]
      const info = framework && component.frameworks[framework]
      if (!info) continue
      for (const [, code = ''] of section.matchAll(/```\w+\n([\s\S]*?)```/g)) {
        examples++
        for (const issue of issues(code, framework)) problems.push(`${slug} ${framework}:${issue.line} ${issue.message}`)
        const tag = (info.tagName ?? info.exportName).replace(/[,[].*$/, '')
        const broken = code.replace(new RegExp(`<${tag}(?=[\\s/>])`), start => `${start} madeUpProp="x"`)
        if (!rules(broken, framework).includes('unknown-prop')) problems.push(`${slug} ${framework}: a made-up prop was not found`)
      }
    }
  }
  assert.ok(examples > 600, `only ${examples} examples were checked`)
  assert.deepEqual(problems, [])
})

test('a component of another library with the same name is not checked as an umstack component', () => {
  clean(`
    import { Link } from 'react-router'
    import { Button } from '@umstack/react'
    export const Nav = () => <><Link to="/courses" prefetch="intent">Courses</Link><Button>Save</Button></>
  `, 'react')
  clean(`
    import { Match, Switch } from 'solid-js'
    export const View = props => <Switch fallback={null}><Match when={props.ready}><p>Ready</p></Match></Switch>
  `, 'solid')
  clean('const Card = (props: { heading: string }) => <h2>{props.heading}</h2>\nexport const Page = () => <Card heading="Courses" />', 'react')
  // Vue templates use native elements with the same words.
  clean('<template><button type="button" formnovalidate><code class="x">a</code></button><select v-model="year"><option>1</option></select></template>', 'vue')
})

test('renamed and namespace imports are still umstack components', () => {
  assert.deepEqual(rules('import { Button as UiButton } from "@umstack/react"\nexport const A = () => <UiButton tone="x">Save</UiButton>', 'react'), ['unknown-prop'])
  assert.deepEqual(rules('import * as Ui from "@umstack/react"\nexport const A = () => <Ui.Button tone="x">Save</Ui.Button>', 'react'), ['unknown-prop'])
})

test('a component that is not imported, does not exist, or belongs to another adapter is an error', () => {
  const found = (code: string, framework: FrameworkId): Partial<CodeIssue> | undefined => issues(code, framework)[0]
  assert.equal(found('import { Input } from "@umstack/react"\nexport const A = () => <><Input label="Name" /><Button>Save</Button></>', 'react')?.rule, 'missing-import')
  assert.match(found('import { DropDown } from "@umstack/react"\nexport const A = () => <DropDown />', 'react')?.suggestion ?? '', /"Dropdown"/)
  assert.match(found('<um-modal-header>Title</um-modal-header>', 'angular')?.suggestion ?? '', /"um-mdl-header"/)
  assert.equal(found('<um-data-grid></um-data-grid>', 'web')?.rule, 'unknown-component')
  assert.equal(found('import { Button } from "@umstack/react"', 'vue')?.rule, 'wrong-adapter')
  assert.equal(found(`
    import { UmInput } from '@umstack/angular'
    @Component({ imports: [UmInput], template: \`<um-btn>Save</um-btn>\` })
  `, 'angular')?.rule, 'missing-import')
})

test('HTML attributes count only for components that take them', () => {
  clean('<Input label="Code" name="code" maxLength={8} autoComplete="off" onBlur={check} data-field="code" />', 'react')
  clean('<Checkbox value="kharkiv" disabled checked>Kharkiv</Checkbox>', 'solid')
  clean('<Input label="Code" name="code" :maxlength="8" @keydown.enter="save" @blur="check" />', 'vue')
  assert.deepEqual(rules('<Checkbox type="radio">Kharkiv</Checkbox>', 'solid'), ['unknown-prop'])
  assert.deepEqual(rules('<Alert title="Saved" onClick={close}>Done</Alert>', 'react'), ['unknown-prop'])
})

test('Web Components take attributes, not JSX names or JavaScript properties', () => {
  assert.match(issues('<um-button fullWidth>Save</um-button>', 'web')[0]?.suggestion ?? '', /"full-width"/)
  assert.match(issues('<um-tree-view label="Files" renderItem="row"></um-tree-view>', 'web')[0]?.message ?? '', /JavaScript property/)
  clean('const page = (color, more) => `<um-button color="${color}" ${more}>Save</um-button>`', 'web')
  clean('<um-tree-view label="Files" default-expanded-keys=\'["a"]\'></um-tree-view>', 'web')
})

test('events use the syntax of the framework', () => {
  assert.match(issues('<Button on:click={save}>Save</Button>', 'svelte')[0]?.suggestion ?? '', /onclick/)
  assert.match(issues('<Button onClick={save}>Save</Button>', 'svelte')[0]?.suggestion ?? '', /onclick/)
  clean('<SearchInput label="Search" @value-change="search" /><Pagination :total="5" @page-change="go" />', 'vue')
  assert.deepEqual(rules('<Pagination :total="5" @page-changed="go" />', 'vue'), ['unknown-prop'])
  assert.deepEqual(rules('<um-btn (pressed)="save()">Save</um-btn>', 'angular'), ['unknown-prop'])
})

test('two-way binding works only for props that support it', () => {
  clean('<Input v-model="name" label="Name" /><Modal v-model:open="open"><ModalHeader>Edit</ModalHeader></Modal>', 'vue')
  clean('<Input bind:value={name} bind:this={field} label="Name" />', 'svelte')
  clean('<um-inp label="Name" [(value)]="name" />', 'angular')
  assert.match(issues('<Switch v-model:checked="on">Mail</Switch>', 'vue')[0]?.suggestion ?? '', /modelValue/)
  assert.deepEqual(rules('<Pagination total={5} bind:page />', 'svelte'), ['unknown-prop'])
})

test('Remix setup options are checked like props', () => {
  assert.deepEqual(rules('<Button setup={{ variant: "primary", colour: "danger" }}>Go</Button>', 'remix'), ['invalid-prop-value', 'unknown-prop'])
  assert.deepEqual(rules('<Button setup={{ disabled: true }}>Go</Button>', 'remix'), ['remix-setup-prop'])
})

test('a missing required prop is an error unless it can come from a spread', () => {
  assert.deepEqual(rules('<EmptyState description="Nothing here" />', 'react'), ['missing-prop'])
  clean('<EmptyState {...state} />', 'react')
})

test('tags after text and inside attributes are checked, comments are not', () => {
  assert.deepEqual(rules('<p>Read the <Link href="/rules" tone="x">rules</Link></p>', 'react'), ['unknown-prop'])
  assert.deepEqual(rules('<Tooltip content="Help" icon={<Button iconOnly><svg /></Button>}>?</Tooltip>', 'react').filter(rule => rule === 'button-accessible-name').length, 1)
  clean('// <Button tone="x">Old</Button>\n/* <Button tone="x" /> */\nexport const A = () => <Button>{/* <Link tone="x" /> */}Save</Button>', 'react')
  clean('<p>See https://example.com and don\'t worry</p><Button>Save</Button>', 'react')
})

test('names come from any language, alternative text, labels and parts that the check can see', () => {
  clean('<um-button>ابدأ الجولة</um-button>', 'web')
  clean('<Button><img src="/a.png" alt="Profile" /></Button>', 'react')
  clean('<um-btn iconOnly [attr.aria-label]="text.close"><svg></svg></um-btn>', 'angular')
  clean('<InputOTP length={6} />', 'react')
  clean('import { DeleteTitle } from "./title"\nimport { AlertDialog } from "@umstack/react"\nexport const A = () => <AlertDialog open={open} onOpenChange={setOpen}><DeleteTitle /></AlertDialog>', 'react')
  clean('<um-alert-dlg [(open)]="open"><um-alert-dlg-heading>Remove?</um-alert-dlg-heading></um-alert-dlg>', 'angular')
  assert.deepEqual(rules('<Button iconOnly><TrashIcon className="x" /></Button>', 'react'), ['button-accessible-name'])
  assert.deepEqual(rules('<MaskedInput label="Номер телефону" mask="## ##" />', 'react'), ['phone-no-masked-input'])
})

test('parseFloat is an error only for the value of the MoneyField', () => {
  const screen = (argument: string) => `const x = parseFloat(${argument})\nexport const A = () => <MoneyField label="Amount" value={amount} onValueChange={setAmount} />`
  assert.deepEqual(rules(screen('amount'), 'react'), ['money-no-parsefloat'])
  clean(screen('element.style.width'), 'react')
  assert.deepEqual(rules('<MoneyField label="Amount" onValueChange={v => setTotal(parseFloat(v))} />', 'react'), ['money-no-parsefloat'])
})

test('positions point into the original code', () => {
  const [issue] = issues('// note\nexport const A = () => (\n  <Button tone="x">Save</Button>\n)', 'react')
  assert.deepEqual([issue?.line, issue?.column], [3, 11])
})
