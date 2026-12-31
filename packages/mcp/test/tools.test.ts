import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { checkCode, findComponent } from '../dist/tools.js'
import type { PropsManifest } from '../dist/tools.js'

const manifest: PropsManifest = JSON.parse(
  await readFile(new URL('../../../docs/props-manifest.json', import.meta.url), 'utf8'),
)

test('checkCode validates unknown props with closest-name suggestions and invalid enum values across frameworks', () => {
  const reactBad = checkCode('<Button variant="primary" isDisabled>Save</Button>', 'react', manifest)
  assert.equal(reactBad.ok, false)
  const invalidVal = reactBad.issues.find(i => i.rule === 'invalid-prop-value')
  assert.ok(invalidVal)
  assert.match(invalidVal.suggestion ?? '', /color="primary"/)
  const unknown = reactBad.issues.find(i => i.rule === 'unknown-prop')
  assert.ok(unknown)
  assert.match(unknown.suggestion ?? '', /"disabled"/)

  const reactGood = checkCode('<Button color="primary" variant="solid" disabled>Save</Button>', 'react', manifest)
  assert.equal(reactGood.ok, true)
  assert.equal(reactGood.issueCount, 0)
})

test('checkCode enforces Remix setup-only props and forbids React imports in Remix', () => {
  const bad = checkCode(`
    import { useState } from 'react'
    import { Button } from '@umstack/remix'
    export function View() { return <Button variant="solid" color="primary">Go</Button> }
  `, 'remix', manifest)
  assert.equal(bad.ok, false)
  assert.ok(bad.issues.some(i => i.rule === 'no-react-in-remix'))
  const setupIssues = bad.issues.filter(i => i.rule === 'remix-setup-prop')
  assert.equal(setupIssues.length, 2)

  const good = checkCode(`
    import type { Handle } from '@remix-run/component'
    import { Button } from '@umstack/remix'
    export function View(_handle: Handle) {
      return () => <Button setup={{ variant: 'solid', color: 'primary', type: 'submit' }}>Go</Button>
    }
  `, 'remix', manifest)
  assert.equal(good.ok, true)
  assert.equal(good.issueCount, 0)
})

test('checkCode enforces Solid 2 APIs and catches Solid 1 imports/splitProps', () => {
  const bad = checkCode(`
    import { render } from 'solid-js/web'
    import { splitProps } from 'solid-js'
    const [local, rest] = splitProps(props, ['color'])
  `, 'solid', manifest)
  assert.equal(bad.ok, false)
  assert.equal(bad.issues.filter(i => i.rule === 'no-solid1-in-solid').length, 2)
})

test('checkCode validates accessibility rules for buttons, fields, dialogs, forms, and nested controls', () => {
  const bad = checkCode(`
    <form onSubmit={save}>
      <Input />
      <Button iconOnly><svg /></Button>
      <Button>Submit</Button>
      <Button><Link href="/x">Nested</Link></Button>
      <AlertDialog open={isOpen} onClose={() => setOpen(false)}>
        <AlertDialogHeader>Delete?</AlertDialogHeader>
      </AlertDialog>
    </form>
  `, 'react', manifest)

  const rules = new Set(bad.issues.map(i => i.rule))
  assert.ok(rules.has('field-accessible-name'))
  assert.ok(rules.has('button-accessible-name'))
  assert.ok(rules.has('form-submit-button'))
  assert.ok(rules.has('no-nested-interactive'))
  assert.ok(rules.has('dialog-accessible-name'))
  assert.ok(rules.has('dialog-open-change'))

  const good = checkCode(`
    <form onSubmit={save}>
      <Input label="Email" name="email" />
      <Button iconOnly aria-label="Help"><svg /></Button>
      <Button type="submit">Submit</Button>
      <AlertDialog open={isOpen} onOpenChange={setOpen}>
        <AlertDialogHeading>Delete item?</AlertDialogHeading>
      </AlertDialog>
    </form>
  `, 'react', manifest)
  assert.equal(good.ok, true)
  assert.equal(good.warningCount, 0)
})

test('checkCode supports Vue, Svelte, Angular, and Web Component templates', () => {
  const vueGood = checkCode(`
    <template>
      <Modal v-model:open="open"><ModalHeader>Settings</ModalHeader></Modal>
      <Button color="primary" variant="flat">Save</Button>
    </template>
  `, 'vue', manifest)
  assert.equal(vueGood.ok, true)

  const svelteGood = checkCode(`
    <Modal bind:open={isOpen}><ModalHeader>Settings</ModalHeader></Modal>
    <Input label="Name" bind:value={name} />
  `, 'svelte', manifest)
  assert.equal(svelteGood.ok, true)

  const ngBad = checkCode(`
    @Component({
      template: \`<um-btn variant="bogus" iconOnly><svg /></um-btn>\`,
    })
  `, 'angular', manifest)
  assert.equal(ngBad.ok, false)
  assert.ok(ngBad.issues.some(i => i.rule === 'invalid-prop-value'))
  assert.ok(ngBad.issues.some(i => i.rule === 'button-accessible-name'))

  const webBad = checkCode('<um-input></um-input><um-button icon-only><svg /></um-button>', 'web', manifest)
  assert.equal(webBad.ok, false)
  assert.ok(webBad.issues.some(i => i.rule === 'field-accessible-name'))
  assert.ok(webBad.issues.some(i => i.rule === 'button-accessible-name'))
})

test('checkCode catches domain mistakes (parseFloat on MoneyField, MaskedInput for phone, internal imports, direct colors)', () => {
  const bad = checkCode(`
    import { MoneyField } from 'packages/react/src/money-field.tsx'
    const total = parseFloat(amount)
    export function Form() {
      return (
        <div style={{ color: '#ff0000' }}>
          <MoneyField label="Amount" value={amount} />
          <MaskedInput label="Phone number" mask="+380 (##) ###-##-##" />
        </div>
      )
    }
  `, 'react', manifest)
  const rules = new Set(bad.issues.map(i => i.rule))
  assert.ok(rules.has('no-internal-imports'))
  assert.ok(rules.has('money-no-parsefloat'))
  assert.ok(rules.has('no-direct-color'))
  assert.ok(rules.has('phone-no-masked-input'))
})

test('findComponent ranks components accurately by need in English and Ukrainian', () => {
  const cases: { need: string; expectedTop: string; notFirst?: string }[] = [
    { need: 'choose many from 500', expectedTop: 'multi-autocomplete', notFirst: 'checkbox-group' },
    { need: 'обрати кілька зі списку на 500 записів', expectedTop: 'multi-autocomplete' },
    { need: 'confirm destructive delete action', expectedTop: 'alert-dialog', notFirst: 'modal' },
    { need: 'підтвердити видалення запису', expectedTop: 'alert-dialog' },
    { need: 'enter a phone number with country code', expectedTop: 'phone-field', notFirst: 'masked-input' },
    { need: 'edit invoice money amount in UAH', expectedTop: 'money-field' },
    { need: 'move items between two lists', expectedTop: 'transfer-list' },
    { need: 'compare two versions of a file side by side', expectedTop: 'diff-viewer' },
    { need: 'handwritten contract signature', expectedTop: 'signature-pad' },
    { need: 'slide-over settings side panel', expectedTop: 'drawer' },
    { need: '6-digit 2FA verification code', expectedTop: 'input-otp' },
  ]

  for (const tc of cases) {
    const matches = findComponent({ need: tc.need, framework: 'react', limit: 5 }, { propsManifest: manifest })
    assert.ok(matches.length > 0, `Expected matches for "${tc.need}"`)
    assert.equal(matches[0]!.slug, tc.expectedTop, `Expected ${tc.expectedTop} first for "${tc.need}", got ${matches[0]!.slug}`)
    if (tc.notFirst) assert.notEqual(matches[0]!.slug, tc.notFirst)
    assert.ok(matches[0]!.reasons.length > 0)
  }

  assert.deepEqual(findComponent({ need: '   ' }, { propsManifest: manifest }), [])
})

test('findComponent finds a new component by its texts and props, without an entry in component-needs.json', () => {
  const workingHours: PropsManifest['components'][number] = {
    slug: 'working-hours',
    name: 'WorkingHours',
    category: 'Forms',
    description: 'Edit weekly opening schedule with breaks.',
    descriptionUk: 'Тижневий графік роботи закладу з перервами.',
    frameworks: {
      react: {
        exportName: 'WorkingHours',
        importPath: '@umstack/react/working-hours',
        sourceFile: 'packages/react/src/working-hours.tsx',
        props: [
          { name: 'className', type: 'string', required: false },
          { name: 'locale', type: 'string', required: false },
          { name: 'timeZone', type: 'string', required: true },
        ],
      },
    },
  }
  const extended: PropsManifest = { ...manifest, components: [...manifest.components, workingHours] }
  for (const need of ['opening schedule of a shop for the week', 'графік роботи закладу з перервою', 'WorkingHours', 'working hours']) {
    const [first] = findComponent({ need, framework: 'react' }, { propsManifest: extended })
    assert.equal(first?.slug, 'working-hours', need)
    assert.deepEqual(first?.keyProps, ['timeZone', 'locale'])
  }
  assert.ok(findComponent({ need: 'working hours', framework: 'vue' }, { propsManifest: extended }).every(match => match.slug !== 'working-hours'))
})

test('findComponent finds every documented component by its own description in both languages', () => {
  const missed: string[] = []
  for (const { slug, category, description, descriptionUk } of manifest.components) {
    if (category === 'Related components') continue
    for (const need of [description, descriptionUk]) {
      assert.ok(need, `${slug} has no Ukrainian description`)
      if (!findComponent({ need, limit: 3 }, { propsManifest: manifest }).some(match => match.slug === slug)) missed.push(`${slug}: ${need}`)
    }
  }
  assert.deepEqual(missed, [])
})

test('findComponent knows only components that exist', async () => {
  const needs = JSON.parse(await readFile(new URL('../src/component-needs.json', import.meta.url), 'utf8'))
  const slugs = new Set(manifest.components.map(component => component.slug))
  assert.deepEqual(Object.keys(needs).filter(slug => !slugs.has(slug)), [])
})

test('findComponent is not led by filler words, and names of parts lead to the part', () => {
  const first = (need: string) => findComponent({ need }, { propsManifest: manifest })[0]?.slug
  assert.notEqual(first('the user should be able to see it when they log out'), 'user')
  assert.equal(first('ModalFooter'), 'modal-footer')
  assert.equal(first('user'), 'user')
})

test('findComponent weighs how many values are chosen and from how many', () => {
  const first = (need: string) => findComponent({ need }, { propsManifest: manifest })[0]?.slug
  assert.equal(first('choose one of 3 plans'), 'radio-group')
  assert.equal(first('choose one of 900 plans'), 'autocomplete')
  assert.equal(first('choose several of 5 plans'), 'checkbox-group')
  assert.equal(first('choose several of 900 plans'), 'multi-autocomplete')
  assert.equal(first('обрати одну з 900 спеціальностей'), 'autocomplete')
  assert.equal(first('обрати декілька з 5 спеціальностей'), 'checkbox-group')
})

test('findComponent trusts rare words more than common ones, and prefers a whole component to its parts', () => {
  const component = (name: string, category: string, description: string): PropsManifest['components'][number] => ({
    slug: name.replace(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase(),
    name,
    category,
    description,
    frameworks: { react: { exportName: name, importPath: '@umstack/react', sourceFile: 'packages/react/src/index.ts', props: [] } },
  })
  const components = [
    ...['Amber', 'Birch', 'Cedar', 'Daisy', 'Elder'].map(name => component(name, 'Display', 'Panel with a glossy surface.')),
    component('Zeppelin', 'Display', 'Magnifies one large picture.'),
    component('Gauge', 'Display', 'Shows one measured value.'),
    component('GaugeCaption', 'Related components', 'Caption of a gauge.'),
  ]
  const first = (need: string) => findComponent({ need }, { propsManifest: { ...manifest, components } })[0]?.slug
  assert.equal(first('glossy magnifies'), 'zeppelin')
  assert.equal(first('gauge with a caption'), 'gauge')
  assert.equal(first('GaugeCaption'), 'gauge-caption')
})
