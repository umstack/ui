import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runOxlint } from './support.ts'

const names = 'AlertDialog, AlertDialogHeader, AlertDialogHeading, Button, Card, Checkbox, Input, Link, Modal, ModalBody, ModalHeader, Popover, Progress'
const classes = names.split(', ').map(name => `Um${name}`).join(', ')
const imports = (adapter: string) => `import { ${names} } from '@umstack/${adapter}'\nimport { Trash } from 'lucide-${adapter}'\nlet open, rest, items`

const wrap = {
  vue: (markup: string) => ({ path: 'App.vue', content: `<script setup lang="ts">\n${imports('vue')}\n</script>\n\n<template>\n${markup}\n</template>\n` }),
  svelte: (markup: string) => ({ path: 'App.svelte', content: `<script lang="ts">\n${imports('svelte')}\n</script>\n\n${markup}\n` }),
  angular: (markup: string) => ({
    path: 'app.ts', content: `import { Component } from '@angular/core'\nimport { ${classes} } from '@umstack/angular'\n\n@Component({ selector: 'app', template: \`\n${markup}\n\` })\nexport class App {}\n`,
  }),
  web: (markup: string) => ({ path: 'App.vue', content: `<script setup lang="ts">\nimport '@umstack/web'\n</script>\n\n<template>\n${markup}\n</template>\n` }),
  webJsx: (markup: string) => ({ path: 'app.tsx', content: `import '@umstack/web'\nexport const view = (<>\n${markup}\n</>)\n` }),
}
type Framework = keyof typeof wrap

async function lint(framework: Framework, markup: string): Promise<string[]> {
  return (await runOxlint([wrap[framework](markup)])).map(({ code, message }) => `${String(code).replace(/^.*\((.*)\)$/, '$1')}: ${message}`)
}

/** Wrong code with the rule that finds it, and the same thing written correctly. */
const cases: Record<Framework, [rule: string, wrong: string, right: string][]> = {
  vue: [
    ['button-accessible-name', '<Button icon-only><Trash /></Button>', '<Button icon-only aria-label="Delete"><Trash /></Button>'],
    ['button-accessible-name', '<Button icon-only><svg v-if="open" /></Button>', '<Button icon-only>{{ open }}</Button>'],
    ['dialog-accessible-name', '<Modal v-model:open="open"><ModalBody>Text</ModalBody></Modal>', '<Modal v-model:open="open"><ModalHeader v-if="open">Title</ModalHeader></Modal>'],
    ['dialog-accessible-name', '<AlertDialog v-model:open="open"><AlertDialogHeader>T</AlertDialogHeader></AlertDialog>', '<AlertDialog v-model:open="open"><AlertDialogHeading>T</AlertDialogHeading></AlertDialog>'],
    ['dialog-open-change', '<Modal :open="open" aria-label="A" />', '<Modal :open="open" aria-label="A" @close="open = false" />'],
    ['field-accessible-name', '<td><Checkbox /></td>', '<td><Checkbox :aria-label="open" /></td>'],
    ['field-accessible-name', '<section><Input v-model="open" /></section>', '<section><Input v-model="open" label="Name" /></section>'],
    ['form-submit-button', '<form @submit.prevent="open"><Button>Save</Button></form>', '<form @submit.prevent="open"><Button type="submit">Save</Button></form>'],
    ['no-deprecated-props', '<Button is-disabled>Save</Button>', '<Button disabled>Save</Button>'],
    ['no-deprecated-props', '<Button :isLoading="open">Save</Button>', '<Button :loading="open">Save</Button>'],
    ['no-nested-interactive', '<Link href="/a"><Button>Open</Button></Link>', '<Link href="/a">Open</Link>'],
    ['no-raw-colors', `<p :style="{ color: open ? '#fff' : 'var(--um-primary)' }">A</p>`, `<p :style="{ color: 'var(--um-primary)' }">A</p>`],
    ['no-raw-colors', '<p style="background: red">A</p>', '<p style="background: var(--um-content1)">A</p>'],
  ],
  svelte: [
    ['button-accessible-name', '<Button iconOnly><Trash /></Button>', '<Button iconOnly aria-label="Delete"><Trash /></Button>'],
    ['dialog-accessible-name', '<Modal bind:open><ModalBody>Text</ModalBody></Modal>', '<Modal bind:open>{#if open}<ModalHeader>Title</ModalHeader>{/if}</Modal>'],
    ['dialog-open-change', '<Modal {open} aria-label="A" />', '<Modal {open} aria-label="A" onOpenChange={value => { open = value }} />'],
    ['field-accessible-name', '<td><Checkbox /></td>', '<td><Checkbox>{open}</Checkbox></td>'],
    ['field-accessible-name', '<section><Input bind:value={open} /></section>', '<section><Input bind:value={open} placeholder="Name" /></section>'],
    ['form-submit-button', '<form onsubmit={open}><Button>Save</Button></form>', '<form onsubmit={open}><Button onclick={open}>Save</Button></form>'],
    ['no-deprecated-props', '<Progress isStriped />', '<Progress striped />'],
    ['no-nested-interactive', '<Link href="/a">{#each items as item}<Button>{item}</Button>{/each}</Link>', '<Link href="/a">{#each items as item}{item}{/each}</Link>'],
    ['no-raw-colors', '<p style:color="#fff">A</p>', '<p style:color="var(--um-primary)">A</p>'],
  ],
  angular: [
    ['button-accessible-name', '<um-btn iconOnly><svg></svg></um-btn>', '<um-btn iconOnly aria-label="Delete"><svg></svg></um-btn>'],
    ['dialog-accessible-name', '<um-mdl [(open)]="open"><um-mdl-body>Text</um-mdl-body></um-mdl>', '<um-mdl [(open)]="open">@if (open) {<um-mdl-header>Title</um-mdl-header>}</um-mdl>'],
    ['dialog-open-change', '<um-mdl [open]="open" aria-label="A"></um-mdl>', '<um-mdl [open]="open" (openChange)="open = $event" aria-label="A"></um-mdl>'],
    ['field-accessible-name', '<td><um-checkbox></um-checkbox></td>', '<td><um-checkbox [aria-label]="open"></um-checkbox></td>'],
    ['field-accessible-name', '<section><um-inp></um-inp></section>', '<section><um-inp label="Name"></um-inp></section>'],
    ['form-submit-button', '<form (ngSubmit)="save()"><um-btn>Save</um-btn></form>', '<form (ngSubmit)="save()"><um-btn type="submit">Save</um-btn></form>'],
    ['no-deprecated-props', '<um-btn isDisabled>Save</um-btn>', '<um-btn [disabled]="true">Save</um-btn>'],
    ['no-nested-interactive', '<um-link href="/a"><um-btn *ngIf="open">Open</um-btn></um-link>', '<um-link href="/a"><b *ngIf="open">Open</b></um-link>'],
    ['no-raw-colors', `<p [style.color]="open ? '#fff' : null">A</p>`, `<p [style.color]="'var(--um-primary)'">A</p>`],
  ],
  web: [
    ['button-accessible-name', '<um-button icon-only><svg /></um-button>', '<um-button icon-only aria-label="Delete"><svg /></um-button>'],
    ['dialog-accessible-name', '<um-modal><um-modal-body>Text</um-modal-body></um-modal>', '<um-modal :open="open"><um-modal-header>Title</um-modal-header></um-modal>'],
    ['field-accessible-name', '<td><um-checkbox /></td>', '<td><um-checkbox>Row</um-checkbox></td>'],
    ['no-deprecated-props', '<um-button is-disabled>Save</um-button>', '<um-button disabled>Save</um-button>'],
  ],
  webJsx: [
    ['button-accessible-name', '<um-button icon-only><svg /></um-button>', '<um-button icon-only aria-label="Delete"><svg /></um-button>'],
    ['field-accessible-name', '<td><um-input /></td>', '<td><um-input label="Name" /></td>'],
    ['no-deprecated-props', '<um-button is-icon-only aria-label="A" />', '<um-button icon-only aria-label="A" />'],
    ['no-nested-interactive', '<um-link href="/a"><um-button>Open</um-button></um-link>', '<um-link href="/a">Open</um-link>'],
  ],
}

for (const framework of Object.keys(cases) as Framework[]) {
  for (const [rule, wrong, right] of cases[framework]) {
    test(`${framework}: ${rule} reports ${wrong}`, async () => {
      const findings = await lint(framework, wrong)
      assert.equal(findings.length, 1, findings.join('\n'))
      assert.ok(findings[0]?.startsWith(`${rule}: `), findings[0])
    })
    test(`${framework}: ${rule} accepts ${right}`, async () => assert.deepEqual(await lint(framework, right), []))
  }
}

test('stays silent when the template does not show enough', async () => {
  const unsure: Record<Exclude<Framework, 'webJsx'>, string> = {
    vue: '<Button icon-only v-bind="rest"><Trash /></Button><Modal :[open]="open" /><Modal v-model:open="open"><slot /></Modal><Popover><template #trigger><Button>A</Button></template></Popover><td><MyField><Checkbox /></MyField></td>',
    svelte: '<Button iconOnly {...rest}><Trash /></Button><Modal bind:open>{@render rest()}</Modal><Modal {open} {...rest} /><svelte:element this={rest}><Checkbox /></svelte:element>',
    angular: '<um-mdl [(open)]="open"><ng-content /></um-mdl><app-field><um-checkbox></um-checkbox></app-field><um-btn iconOnly><mat-icon>x</mat-icon></um-btn>',
    web: '<um-modal v-bind="rest" /><my-field><um-checkbox /></my-field>',
  }
  for (const [framework, markup] of Object.entries(unsure)) assert.deepEqual(await lint(framework as Framework, markup), [], framework)
})

test('names the line of the element, and marks the import or the template itself', async () => {
  const at = async (framework: Framework, markup: string) => {
    const [finding] = await runOxlint([wrap[framework](markup)])
    assert.ok(finding !== undefined)
    return { line: finding.labels[0]?.span.line, message: finding.message }
  }
  const vue = await at('vue', '<p />\n<Button icon-only />')
  assert.equal(vue.line, 2)
  assert.match(vue.message, /^This Button has no .* \(Template: line 9\.\)$/)
  const angular = await at('angular', '<p></p>\n<um-btn iconOnly></um-btn>')
  assert.equal(angular.line, 6)
  assert.match(angular.message, /^This `<um-btn>` has no [^(]*$/)
})

test('reads the file of `templateUrl`', async () => {
  const [finding, ...others] = await runOxlint([
    { path: 'src/app.ts', content: `import { Component } from '@angular/core'\nimport { UmButton } from '@umstack/angular/button'\n\n@Component({ selector: 'app', templateUrl: './app.html' })\nexport class App {}\n` },
    { path: 'src/app.html', content: '<p></p>\n<um-btn iconOnly></um-btn>\n' },
  ])
  assert.ok(finding !== undefined)
  assert.deepEqual(others, [])
  assert.equal(finding.labels[0]?.span.line, 4)
  assert.match(finding.message, /\(Template: app\.html, line 2\.\)$/)
})

test('reports a template once when the file has two scripts', async () => {
  const markup = '<p style="color: red">A</p>'
  const findings = await runOxlint([
    { path: 'Two.vue', content: `<script lang="ts">\nexport const a = 1\n</script>\n<script setup lang="ts">\nconst b = 1\n</script>\n<template>${markup}</template>` },
    { path: 'Two.svelte', content: `<script module lang="ts">\nexport const a = 1\n</script>\n<script lang="ts">\nconst b = 1\n</script>\n${markup}` },
  ])
  assert.deepEqual(findings.map(({ filename }) => filename).sort(), ['Two.svelte', 'Two.vue'])
})

test('does not stop on code that is not finished, or without a compiler', async () => {
  assert.deepEqual(await runOxlint([
    { path: 'Broken.svelte', content: '<script>\nlet a = 1\n</script>\n{#if a}<p' },
    { path: 'Broken.vue', content: '<script setup>\nlet a = 1\n</script>\n<template><p v-if="a ===">' },
    { path: 'Pug.vue', content: '<script setup>\nlet a = 1\n</script>\n<template lang="pug">\np(style="color: red")\n</template>' },
  ]), [])
  assert.deepEqual(await runOxlint([wrap.vue('<Button icon-only />'), wrap.angular('<um-btn iconOnly></um-btn>')], { hasCompilers: false }), [])
})
