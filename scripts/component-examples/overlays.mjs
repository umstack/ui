function dialogExample({ component, components, title, body, footer, notes, alert = false }) {
  const heading = alert
    ? `<AlertDialogHeader>
      <AlertDialogIcon>!</AlertDialogIcon>
      <AlertDialogHeading>${title}</AlertDialogHeading>
    </AlertDialogHeader>`
    : `<${component}Header>${title}</${component}Header>`
  const content = `${heading}
    <${component}Body>${body}</${component}Body>
    <${component}Footer>
      <button id="dialog-cancel" type="button" data-dialog-close="cancel">${alert ? 'Keep draft' : 'Close'}</button>${footer ? `
      ${footer}` : ''}
    </${component}Footer>`
  const example = (button, dialog, parts = content) => `<div>
  <button type="button" aria-haspopup="dialog" ${button}>${alert ? 'Review removal' : `Open ${component.toLowerCase()}`}</button>
  <${component} ${dialog}>
    ${parts}
  </${component}>
</div>`
  const firstFocus = 'initialFocus="#dialog-cancel"'
  const explicitDismissal = alert ? ' noDismiss noKeyboardDismiss' : ''

  return {
    components,
    notes,
    markup: example('onClick={() => setOpen(true)}', `open={open} onOpenChange={setOpen} ${firstFocus}${explicitDismissal}`),
    variants: {
      web: example('id="dialog-open"', 'id="dialog-example" initial-focus="#dialog-cancel"'),
      remix: example("mix={[on('click', () => { open = true; handle.update() })]}", `open={open} onOpenChange={setOpen} ${firstFocus}`),
      vue: example('@click="open = true"', `v-model:open="open" ${firstFocus}${explicitDismissal}`),
      svelte: example('onclick={() => { open = true }}', `bind:open ${firstFocus}${explicitDismissal}`),
      solid: example('onClick={() => setOpen(true)}', `open={open()} onOpenChange={setOpen} ${firstFocus}${explicitDismissal}`),
      angular: example('(click)="open = true"', `[(open)]="open"${explicitDismissal}`, content.replace('id="dialog-cancel"', 'autofocus=""')),
    },
    variantSetup: {
      web: {
        body: `document.getElementById('dialog-open')?.addEventListener('click', () => {
  document.getElementById('dialog-example')?.setAttribute('open', '')
})`,
      },
      remix: {
        imports: ["import { on } from '@remix-run/component'"],
        body: `let open = false
function setOpen(next: boolean) {
  open = next
  handle.update()
}`,
      },
      react: { imports: ["import { useState } from 'react'"], body: 'const [open, setOpen] = useState(false)' },
      vue: { imports: ["import { ref } from 'vue'"], body: 'const open = ref(false)' },
      svelte: { body: 'let open = $state(false)' },
      solid: { imports: ["import { createSignal } from 'solid-js'"], body: 'const [open, setOpen] = createSignal(false)' },
      angular: { body: 'open = false' },
    },
  }
}

const commands = `const commands = [
  { value: 'new-course', label: 'New course', section: 'Create', shortcut: 'mod+shift+n', icon: 'M12 5v14M5 12h14' },
  { value: 'gradebook', label: 'Open gradebook', section: 'Go to', keywords: ['marks', 'scores'] },
  { value: 'archive', label: 'Archive course', section: 'Manage', description: 'Only owners can archive', disabled: true },
]`
const angularCommands = commands.replace('const commands', 'readonly commands')
const paletteExample = (button, palette) => `<button type="button" aria-haspopup="dialog" ${button}>Search commands</button>
<CommandPalette ${palette} hotkey="mod+k" label="Course commands"`

const tourSteps = `const steps = [
  { target: '#course-search', title: 'Find a course', content: 'Search by name or teacher.' },
  { target: '#new-course', title: 'Create your own', content: 'A draft stays private until you publish it.' },
]`
const finish = `const finish = ({ reason, version }) => {
  if (reason !== 'missing') localStorage.setItem('courses-tour', version ?? '')
}`
const typedFinish = `const finish = ({ reason, version }: TourEndDetails) => {
  if (reason !== 'missing') localStorage.setItem('courses-tour', version ?? '')
}`
const tourExample = (button, tour) => `<input id="course-search" type="search" aria-label="Search courses" />
<button type="button" id="new-course">New course</button>
<button type="button" ${button}>Show me around</button>
<ProductTour ${tour} version="2026-12"`
const hintExample = (button, hint) => `<button type="button" id="export-grades" ${button}>Export grades</button>
<FeatureHint target="#export-grades" ${hint} content="Download all grades in one file." version="export-1"`
const remixOpen = `let open = false
function setOpen(next: boolean) {
  open = next
  handle.update()
}`
const tourType = framework => `import type { TourEndDetails } from '@umstack/${framework}'`

const popoverDetails = '<p>The enrollment deadline is Friday.</p>'
const dropdownItems = `<DropdownItem>View course</DropdownItem>
  <DropdownItem disabled>Archive course</DropdownItem>`

export const examples = [
  dialogExample({
    component: 'Modal',
    components: ['modal', 'modal-header', 'modal-body', 'modal-footer'],
    title: 'Enrollment details',
    body: 'Enrollment closes on Friday.',
    notes: 'Use the header and body for the native dialog’s accessible name and description. The opener receives focus again after dismissal when it remains connected.',
  }),
  dialogExample({
    component: 'Drawer',
    components: ['drawer', 'drawer-header', 'drawer-body', 'drawer-footer'],
    title: 'Course information',
    body: 'Two sections are available this term.',
    notes: 'Name the drawer through its header and keep its content and actions inside the body and footer. Controlled owners should accept a close request by updating visibility.',
  }),
  dialogExample({
    component: 'AlertDialog',
    components: ['alert-dialog', 'alert-dialog-header', 'alert-dialog-heading', 'alert-dialog-body', 'alert-dialog-footer', 'alert-dialog-icon'],
    title: 'Remove this draft?',
    body: 'Removing a draft permanently deletes its unsaved content.',
    footer: '<button type="button" data-dialog-close="remove">Remove draft</button>',
    notes: 'Focus the safer action first. This confirmation requires an explicit choice. Handle the action value through the adapter’s close API to apply changes in your application.',
    alert: true,
  }),
  {
    components: ['command-palette'],
    notes: 'Commands are data. Handle the chosen value in the action callback: the palette has already closed and restored focus by then. hotkey has no default, and mod means Cmd on Apple devices and Ctrl elsewhere. A command’s shortcut is only a hint, so bind that key in your application. For server results, pass filter={false}, update items when the query changes and set loading while a request runs. See docs/components/command-palette.md for matching, controlled visibility and the per-framework names.',
    markup: `${paletteExample('onClick={() => setOpen(true)}', 'items={commands} open={open} onOpenChange={setOpen}')} onAction={value => console.log(value)} />`,
    variants: {
      web: `${paletteExample('id="open-commands"', 'id="commands"')}></CommandPalette>`,
      remix: `${paletteExample("mix={[on('click', () => setOpen(true))]}", 'items={commands} open={open} onOpenChange={setOpen}')} onAction={value => console.log(value)} />`,
      vue: `${paletteExample('@click="open = true"', ':items="commands" v-model:open="open"')} @action="run" />`,
      svelte: `${paletteExample('onclick={() => { open = true }}', 'items={commands} bind:open')} onAction={value => console.log(value)} />`,
      solid: `${paletteExample('onClick={() => setOpen(true)}', 'items={commands} open={open()} onOpenChange={setOpen}')} onAction={value => console.log(value)} />`,
      angular: `${paletteExample('(click)="open = true"', '[items]="commands" [(open)]="open"')} (action)="run($event.value)" />`,
    },
    variantSetup: {
      web: {
        body: `const palette = document.getElementById('commands')
palette.items = [
${commands.split('\n').slice(1, -1).join('\n')}
]
palette.addEventListener('um-action', event => console.log(event.detail.value))
document.getElementById('open-commands')?.addEventListener('click', () => palette.showModal())`,
      },
      remix: {
        imports: ["import { on } from '@remix-run/component'"],
        body: `${commands}
let open = false
function setOpen(next: boolean) {
  open = next
  handle.update()
}`,
      },
      react: { imports: ["import { useState } from 'react'"], body: `${commands}\nconst [open, setOpen] = useState(false)` },
      vue: {
        imports: ["import { ref } from 'vue'"],
        body: `${commands}\nconst open = ref(false)\nconst run = (value: string) => console.log(value)`,
      },
      svelte: { body: `${commands}\nlet open = $state(false)` },
      solid: { imports: ["import { createSignal } from 'solid-js'"], body: `${commands}\nconst [open, setOpen] = createSignal(false)` },
      angular: { body: `${angularCommands}\nopen = false\nrun(value: string) { console.log(value) }` },
    },
  },
  {
    components: ['product-tour'],
    notes: 'Start the tour from a user action or your own first-visit check: open belongs to the application and nothing opens on load. The page behind stays usable. Steps whose element is missing or hidden are skipped. Store version when the tour ends, except for the reason "missing", when the user saw nothing. See docs/components/product-tour.md for focus, Escape and the per-framework names.',
    markup: `${tourExample('onClick={() => setOpen(true)}', 'steps={steps} open={open} onOpenChange={setOpen}')} onEnd={finish} />`,
    variants: {
      web: `${tourExample('id="show-tour"', 'id="tour"')}></ProductTour>`,
      remix: `${tourExample("mix={[on('click', () => setOpen(true))]}", 'steps={steps} open={open} onOpenChange={setOpen}')} onEnd={finish} />`,
      vue: `${tourExample('@click="open = true"', ':steps="steps" v-model:open="open"')} @end="finish" />`,
      svelte: `${tourExample('onclick={() => { open = true }}', 'steps={steps} bind:open')} onEnd={finish} />`,
      solid: `${tourExample('onClick={() => setOpen(true)}', 'steps={steps} open={open()} onOpenChange={setOpen}')} onEnd={finish} />`,
      angular: `${tourExample('(click)="open = true"', '[steps]="steps" [(open)]="open"')} (end)="finish($event)" />`,
    },
    variantSetup: {
      web: {
        body: `const tour = document.getElementById('tour')
tour.steps = [
${tourSteps.split('\n').slice(1, -1).join('\n')}
]
${finish}
tour.addEventListener('um-end', event => finish(event.detail))
document.getElementById('show-tour')?.addEventListener('click', () => tour.start())`,
      },
      remix: { imports: ["import { on } from '@remix-run/component'", tourType('remix')], body: `${tourSteps}\n${remixOpen}\n${typedFinish}` },
      react: { imports: ["import { useState } from 'react'", tourType('react')], body: `${tourSteps}\nconst [open, setOpen] = useState(false)\n${typedFinish}` },
      vue: { imports: ["import { ref } from 'vue'", tourType('vue')], body: `${tourSteps}\nconst open = ref(false)\n${typedFinish}` },
      svelte: { imports: [tourType('svelte')], body: `${tourSteps}\nlet open = $state(false)\n${typedFinish}` },
      solid: { imports: ["import { createSignal } from 'solid-js'", tourType('solid')], body: `${tourSteps}\nconst [open, setOpen] = createSignal(false)\n${typedFinish}` },
      angular: {
        imports: [tourType('angular')],
        body: `${tourSteps.replace('const steps', 'readonly steps')}\nopen = false\n${typedFinish.replace('const finish', 'readonly finish')}`,
      },
    },
  },
  {
    components: ['feature-hint'],
    notes: 'One hint for one element. It does not move focus or scroll, so render it right after its element to keep its button next in the Tab order. Show it from your own code and store version when it ends. In Web Components use heading instead of title. See docs/components/product-tour.md.',
    markup: `${hintExample('onClick={() => setOpen(true)}', 'open={open} onOpenChange={setOpen} title="New: export to Excel"')} />`,
    variants: {
      web: `${hintExample('', 'id="hint" heading="New: export to Excel"').replace(' >', '>')}></FeatureHint>`,
      remix: `${hintExample("mix={[on('click', () => setOpen(true))]}", 'open={open} onOpenChange={setOpen} title="New: export to Excel"')} />`,
      vue: `${hintExample('@click="open = true"', 'v-model:open="open" title="New: export to Excel"')} />`,
      svelte: `${hintExample('onclick={() => { open = true }}', 'bind:open title="New: export to Excel"')} />`,
      solid: `${hintExample('onClick={() => setOpen(true)}', 'open={open()} onOpenChange={setOpen} title="New: export to Excel"')} />`,
      angular: `${hintExample('(click)="open = true"', '[(open)]="open" title="New: export to Excel"')} />`,
    },
    variantSetup: {
      web: { body: `const hint = document.getElementById('hint')\ndocument.getElementById('export-grades')?.addEventListener('click', () => hint.show())` },
      remix: { imports: ["import { on } from '@remix-run/component'"], body: remixOpen },
      react: { imports: ["import { useState } from 'react'"], body: 'const [open, setOpen] = useState(false)' },
      vue: { imports: ["import { ref } from 'vue'"], body: 'const open = ref(false)' },
      svelte: { body: 'let open = $state(false)' },
      solid: { imports: ["import { createSignal } from 'solid-js'"], body: 'const [open, setOpen] = createSignal(false)' },
      angular: { body: 'open = false' },
    },
  },
  {
    components: ['popover'],
    notes: 'Give the trigger a visible name. React, Solid, and Vue reuse a Button or native button passed as the trigger. In Angular, mark it with the trigger attribute: <um-button trigger>Open</um-button>. In Svelte, set triggerAsChild and spread the snippet’s props onto your own button: {#snippet trigger(props)}<Button {...props}>Open</Button>{/snippet}. React, Solid, and Angular accept an explicit accessible name on the popup. Use Modal for content that requires a named dialog in the other adapters.',
    markup: `<Popover trigger="Course details" aria-label="Course details">
  ${popoverDetails}
</Popover>`,
    variants: {
      web: `<Popover>
  <button slot="trigger" type="button">Course details</button>
  ${popoverDetails}
</Popover>`,
      remix: `<Popover trigger="Course details">
  ${popoverDetails}
</Popover>`,
      vue: `<Popover>
  <template #trigger>Course details</template>
  ${popoverDetails}
</Popover>`,
      svelte: `<Popover>
  {#snippet trigger()}Course details{/snippet}
  ${popoverDetails}
</Popover>`,
    },
  },
  {
    components: ['dropdown', 'dropdown-item'],
    notes: 'Use a named trigger and keep each action in its own DropdownItem. Connect enabled items to application actions and use disabled for unavailable actions. React, Solid, and Vue reuse a Button or native button passed as the trigger. In Angular, mark it with the trigger attribute: <um-button trigger>Open</um-button>. In Svelte, set triggerAsChild and spread the snippet’s props onto your own button: {#snippet trigger(props)}<Button {...props}>Open</Button>{/snippet}. closeOnSelect={false} keeps the menu open after a choice (:close-on-select="false" in Vue, [closeOnSelect]="false" in Angular).',
    markup: `<Dropdown trigger="Course actions">
  ${dropdownItems}
</Dropdown>`,
    variants: {
      web: `<Dropdown>
  <button slot="trigger" type="button">Course actions</button>
  ${dropdownItems}
</Dropdown>`,
      vue: `<Dropdown>
  <template #trigger>Course actions</template>
  ${dropdownItems}
</Dropdown>`,
      svelte: `<Dropdown>
  {#snippet trigger()}Course actions{/snippet}
  ${dropdownItems}
</Dropdown>`,
    },
  },
  {
    components: ['tooltip'],
    notes: 'Keep the trigger’s visible name. Tooltips supplement it and should contain brief, noninteractive guidance.',
    markup: `<Tooltip content="Downloads a CSV file">
  <button type="button">Export roster</button>
</Tooltip>`,
  },
  {
    components: ['toast', 'toast-region'],
    notes: 'Keep an announcement region mounted and add the notification after an operation completes. This example stays visible. If you offer dismissal in a framework adapter, handle removal in the owning component and return focus when an action inside the toast held it.',
    markup: `<ToastRegion placement="bottom-right" label="Course notifications">
  <Toast title="Course saved" color="success" duration={0}>You can continue editing.</Toast>
</ToastRegion>`,
    variants: {
      angular: `<ToastRegion placement="bottom-right" label="Course notifications">
  <Toast title="Course saved" description="You can continue editing." color="success" duration={0}></Toast>
</ToastRegion>`,
      web: `<ToastRegion placement="bottom-right" label="Course notifications">
  <Toast title="Course saved" color="success" description="You can continue editing." duration="0"></Toast>
</ToastRegion>`,
      remix: `<ToastRegion setup={{ placement: 'bottom-right' }} label="Course notifications">
  <Toast title="Course saved" setup={{ color: 'success' }} duration={0}>You can continue editing.</Toast>
</ToastRegion>`,
      vue: `<ToastRegion placement="bottom-right" label="Course notifications">
  <Toast color="success" duration={0}>
    <template #title>Course saved</template>
    You can continue editing.
  </Toast>
</ToastRegion>`,
      svelte: `<ToastRegion placement="bottom-right" label="Course notifications">
  <Toast color="success" duration={0}>
    {#snippet title()}Course saved{/snippet}
    You can continue editing.
  </Toast>
</ToastRegion>`,
    },
  },
  {
    components: ['toaster'],
    notes: 'Renders queued notifications. useToast() (injectToast() in Angular) returns the shared queue; in Remix pass handle to read an ancestor Toaster. Web Components bind <um-toaster> to defaultToastQueue or to the queue set on its queue property. For a separate queue, call createToastQueue() once outside the component. Supports maxVisible waiting promotion, promise() updates, SSR safety, and focus restoration; see docs/components/toast.md.',
    markup: `<Button onClick={() => toast.add({ title: 'Saved' })}>Save</Button>
<Toaster placement="top-right" label="Notifications" />`,
    variants: {
      web: `<Button id="save-toast">Save</Button>
<Toaster placement="top-right" label="Notifications"></Toaster>`,
      remix: `<Button mix={on('click', () => toast.add({ title: 'Saved' }))}>Save</Button>
<Toaster placement="top-right" label="Notifications" />`,
      angular: `<Button (click)="toast.add({ title: 'Saved' })">Save</Button>
<Toaster placement="top-right" label="Notifications" />`,
      vue: `<Button @click="toast.add({ title: 'Saved' })">Save</Button>
<Toaster placement="top-right" label="Notifications" />`,
      svelte: `<Button onclick={() => toast.add({ title: 'Saved' })}>Save</Button>
<Toaster placement="top-right" label="Notifications" />`,
    },
    variantSetup: {
      web: {
        imports: ["import { defaultToastQueue } from '@umstack/web'"],
        body: `document.getElementById('save-toast')?.addEventListener('click', () => {
  defaultToastQueue.add({ title: 'Saved' })
})`,
      },
      remix: {
        imports: ["import { on } from '@remix-run/component'", "import { useToast } from '@umstack/remix'"],
        body: 'const toast = useToast(handle)',
      },
      react: {
        imports: ["import { useToast } from '@umstack/react'"],
        body: 'const toast = useToast()',
      },
      solid: {
        imports: ["import { useToast } from '@umstack/solid'"],
        body: 'const toast = useToast()',
      },
      angular: {
        imports: ["import { injectToast } from '@umstack/angular'"],
        body: 'readonly toast = injectToast()',
      },
      vue: {
        imports: ["import { useToast } from '@umstack/vue'"],
        body: 'const toast = useToast()',
      },
      svelte: {
        imports: ["import { useToast } from '@umstack/svelte'"],
        body: 'const toast = useToast()',
      },
    },
  },
]
