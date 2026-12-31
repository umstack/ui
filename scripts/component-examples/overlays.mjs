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
  const reactExplicitDismissal = alert ? ' dismissable={false} keyboardDismissDisabled' : ''

  return {
    components,
    notes,
    markup: example('onClick={() => setOpen(true)}', `open={open} onOpenChange={setOpen} ${firstFocus}${reactExplicitDismissal}`),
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
    notes: 'Use the header and body for the native dialog’s accessible name and description. The opener receives focus again after dismissal when it remains connected. Pass movable for a window that people drag by its header or move with a button in it (translate its name with moveLabel), fullScreenOnMobile to fill the screen of a phone, nonModal to keep the page usable, or queue to wait until no other dialog is open. See docs/components/dialogs.md.',
  }),
  dialogExample({
    component: 'Drawer',
    components: ['drawer', 'drawer-header', 'drawer-body', 'drawer-footer'],
    title: 'Course information',
    body: 'Two sections are available this term.',
    notes: 'Name the drawer through its header and keep its content and actions inside the body and footer. Controlled owners should accept a close request by updating visibility. Pass nonModal for a side panel that leaves the page usable, or queue to wait until no other dialog is open.',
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
    notes: 'Commands are data. Handle the chosen value in the action callback: the palette has already closed and restored focus by then. hotkey has no default, and mod means Cmd on Apple devices and Ctrl elsewhere. A command’s shortcut is only a hint, so bind that key in your application. Add children and pageTitle on an item for nested pages (Backspace/Escape returns to the parent page), pass showRecent and allowFavorites for recent and favourite commands, and storageKey to keep both between visits. For server results, pass filter={false}, update items when the query changes and set loading while a request runs. See docs/components/command-palette.md for matching, controlled visibility and the per-framework names.',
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
    components: ['hover-card'],
    notes: 'Put a link inside, and only extras into the card: a finger follows the link and never sees the card. In a paragraph use inline elements in the card, because HTML does not allow blocks there. Keyboard focus opens it too, and Escape closes it. For content that people need, use Popover. See the [hover card contract](../hover-card.md).',
    markup: `<HoverCard label="About Olena Kovalenko" content={<span>Professor, Computer Science. Room 214.</span>}><a href="/teachers/olena">Olena Kovalenko</a></HoverCard>`,
    variants: {
      web: `<HoverCard label="About Olena Kovalenko">
  <a href="/teachers/olena">Olena Kovalenko</a>
  <span slot="content">Professor, Computer Science. Room 214.</span>
</HoverCard>`,
      vue: `<HoverCard label="About Olena Kovalenko">
  <a href="/teachers/olena">Olena Kovalenko</a>
  <template #content><span>Professor, Computer Science. Room 214.</span></template>
</HoverCard>`,
      svelte: `<HoverCard label="About Olena Kovalenko">
  <a href="/teachers/olena">Olena Kovalenko</a>
  {#snippet content()}<span>Professor, Computer Science. Room 214.</span>{/snippet}
</HoverCard>`,
      angular: `<HoverCard label="About Olena Kovalenko">
  <a href="/teachers/olena">Olena Kovalenko</a>
  <span content>Professor, Computer Science. Room 214.</span>
</HoverCard>`,
    },
  },
  {
    components: ['context-menu'],
    notes: 'Wrap the whole list or table once and find the row from target.closest(…) in onAction. Repeat every action with a visible button, because many people never try a right click. The area needs something that takes focus, or the keyboard cannot open the menu. Text fields keep the menu of the browser. Keys are unique in the whole menu, also in submenus. See the [context menu contract](../context-menu.md).',
    markup: `<ContextMenu label="Actions with the file" items={[{ key: 'open', label: 'Open' }, { key: 'delete', label: 'Delete', danger: true, separator: true }]}>
  <a href="/files/syllabus.pdf">Syllabus.pdf</a>
</ContextMenu>`,
    variants: {
      web: `<ContextMenu label="Actions with the file"
  items='[{"key":"open","label":"Open"},{"key":"delete","label":"Delete","danger":true,"separator":true}]'>
  <a href="/files/syllabus.pdf">Syllabus.pdf</a>
</ContextMenu>`,
    },
  },
  {
    components: ['menubar'],
    notes: 'For the commands of an editor or another tool. For links to the pages of a site use Navbar or MegaMenu, because a menu item is not a link. The items of a menu have the format of ContextMenu, and their keys are unique in the whole bar. Shortcuts are only shown; useHotkey makes them work. See the [menubar contract](../menubar.md).',
    markup: `<Menubar label="Document" items={[{ key: 'file', label: 'File', items: [{ key: 'new', label: 'New' }, { key: 'print', label: 'Print' }] }, { key: 'view', label: 'View', items: [{ key: 'outline', label: 'Outline', checked: true }] }]} />`,
    variants: {
      web: `<Menubar label="Document"
  items='[{"key":"file","label":"File","items":[{"key":"new","label":"New"},{"key":"print","label":"Print"}]},{"key":"view","label":"View","items":[{"key":"outline","label":"Outline","checked":true}]}]'></Menubar>`,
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
      remix: `<Button mix={on('click', () => { toast.add({ title: 'Saved' }) })}>Save</Button>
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
  {
    components: ['confirm-popover'],
    notes: 'Asks a question next to its button. Focus starts on the safer Cancel button, Escape and a press outside cancel, and focus returns to the trigger. When the confirm callback returns a promise (confirmAction in Angular), the bubble stays open and busy until it settles, and shows failedLabel when it rejects.',
    markup: `<ConfirmPopover title="Delete draft?" confirmLabel="Delete" cancelLabel="Keep" onConfirm={() => console.log('deleted')}>
  <button type="button">Delete draft</button>
</ConfirmPopover>`,
    variants: {
      web: `<ConfirmPopover id="confirm-delete" title="Delete draft?" confirm-label="Delete" cancel-label="Keep">
  <button type="button">Delete draft</button>
</ConfirmPopover>`,
      angular: `<ConfirmPopover title="Delete draft?" confirmLabel="Delete" cancelLabel="Keep" (confirm)="remove()">
  <button type="button">Delete draft</button>
</ConfirmPopover>`,
    },
    variantSetup: {
      web: { body: "document.getElementById('confirm-delete')?.addEventListener('um-confirm', () => console.log('deleted'))" },
      angular: { body: "remove() { console.log('deleted') }" },
    },
  },
  {
    components: ['selection-bar'],
    notes: 'Actions for selected rows. The bar is there while count is above zero. Escape clears the selection unless someone types or another overlay is open. Select all appears when you handle it (showSelectAll in Angular). The bar owns no selection: change count in your own state.',
    markup: `<SelectionBar count={3} total={12} placement="inline" actions={actions} onAction={id => console.log(id)} />`,
    variants: {
      web: `<SelectionBar id="selection-bar" count="3" total="12" placement="inline"></SelectionBar>`,
      angular: `<SelectionBar [count]="3" [total]="12" placement="inline" [actions]="actions" (action)="run($event.id)" />`,
    },
    variantSetup: {
      web: { body: "const bar = document.getElementById('selection-bar')\nbar.actions = [{ id: 'export', label: 'Export' }, { id: 'delete', label: 'Delete', color: 'danger' }]" },
      react: { body: "const actions = [{ id: 'export', label: 'Export' }, { id: 'delete', label: 'Delete', color: 'danger' as const }]" },
      remix: { body: "const actions = [{ id: 'export', label: 'Export' }, { id: 'delete', label: 'Delete', color: 'danger' as const }]" },
      vue: { body: "const actions = [{ id: 'export', label: 'Export' }, { id: 'delete', label: 'Delete', color: 'danger' as const }]" },
      svelte: { body: "const actions = [{ id: 'export', label: 'Export' }, { id: 'delete', label: 'Delete', color: 'danger' as const }]" },
      solid: { body: "const actions = [{ id: 'export', label: 'Export' }, { id: 'delete', label: 'Delete', color: 'danger' as const }]" },
      angular: { body: "readonly actions = [{ id: 'export', label: 'Export' }, { id: 'delete', label: 'Delete', color: 'danger' as const }]\nrun(id: string) { console.log(id) }" },
    },
  },
  {
    components: ['unsaved-changes-bar'],
    notes: 'Save and discard stay in view while dirty is true. When the save callback returns a promise (saveAction in Angular), the bar is busy until it settles, and shows failedLabel when it rejects. The bar does not stop people from leaving the page.',
    markup: `<UnsavedChangesBar dirty={dirty} placement="inline" onSave={() => setDirty(false)} onDiscard={() => setDirty(false)} />`,
    variants: {
      web: `<UnsavedChangesBar id="unsaved-bar" dirty placement="inline"></UnsavedChangesBar>`,
      remix: `<UnsavedChangesBar dirty={dirty} placement="inline" onSave={() => { dirty = false; handle.update() }} onDiscard={() => { dirty = false; handle.update() }} />`,
      vue: `<UnsavedChangesBar :dirty="dirty" placement="inline" :onSave="clear" :onDiscard="clear" />`,
      svelte: `<UnsavedChangesBar {dirty} placement="inline" onSave={() => { dirty = false }} onDiscard={() => { dirty = false }} />`,
      solid: `<UnsavedChangesBar dirty={dirty()} placement="inline" onSave={() => { setDirty(false) }} onDiscard={() => { setDirty(false) }} />`,
      angular: `<UnsavedChangesBar [dirty]="dirty" placement="inline" (save)="dirty = false" (discard)="dirty = false" />`,
    },
    variantSetup: {
      web: { body: "const bar = document.getElementById('unsaved-bar')\nbar.addEventListener('um-save', () => bar.removeAttribute('dirty'))" },
      remix: { body: 'let dirty = true' },
      react: { imports: ["import { useState } from 'react'"], body: 'const [dirty, setDirty] = useState(true)' },
      vue: { imports: ["import { ref } from 'vue'"], body: 'const dirty = ref(true)\nconst clear = () => { dirty.value = false }' },
      svelte: { body: 'let dirty = $state(true)' },
      solid: { imports: ["import { createSignal } from 'solid-js'"], body: 'const [dirty, setDirty] = createSignal(true)' },
      angular: { body: 'dirty = true' },
    },
  },
  {
    components: ['connection-bar'],
    notes: 'Says that the connection is lost, and shortly that it is back. Without status the bar follows the browser, which knows only about the network of the device: pass checkConnection to ask your server. The retry button appears when you pass onRetry or checkConnection. Angular cannot see whether someone listens to (retry), so also set showRetry.',
    markup: `<ConnectionBar status="offline" placement="inline" onRetry={() => console.log('retry')} />`,
    variants: {
      web: `<ConnectionBar status="offline" placement="inline" show-retry></ConnectionBar>`,
      angular: `<ConnectionBar status="offline" placement="inline" [showRetry]="true" (retry)="retry()" />`,
    },
    variantSetup: {
      angular: { body: "retry() { console.log('retry') }" },
    },
  },
  {
    components: ['shortcut-sheet'],
    notes: 'A list of keyboard shortcuts that ? opens and closes, except while someone types. Change the key with hotkey, or pass false. The list only describes shortcuts: bind them in your application. Offer a button as well, because phones have no ? key.',
    markup: `<ShortcutSheet groups={groups} searchable />`,
    variants: {
      web: `<ShortcutSheet id="shortcuts" searchable></ShortcutSheet>`,
      angular: `<ShortcutSheet [groups]="groups" [searchable]="true" />`,
    },
    variantSetup: {
      web: { body: "document.getElementById('shortcuts').groups = [{ title: 'Navigation', items: [{ keys: 'mod+k', label: 'Command palette' }, { keys: '?', label: 'Shortcuts' }] }]" },
      react: { body: "const groups = [{ title: 'Navigation', items: [{ keys: 'mod+k', label: 'Command palette' }, { keys: '?', label: 'Shortcuts' }] }]" },
      remix: { body: "const groups = [{ title: 'Navigation', items: [{ keys: 'mod+k', label: 'Command palette' }, { keys: '?', label: 'Shortcuts' }] }]" },
      vue: { body: "const groups = [{ title: 'Navigation', items: [{ keys: 'mod+k', label: 'Command palette' }, { keys: '?', label: 'Shortcuts' }] }]" },
      svelte: { body: "const groups = [{ title: 'Navigation', items: [{ keys: 'mod+k', label: 'Command palette' }, { keys: '?', label: 'Shortcuts' }] }]" },
      solid: { body: "const groups = [{ title: 'Navigation', items: [{ keys: 'mod+k', label: 'Command palette' }, { keys: '?', label: 'Shortcuts' }] }]" },
      angular: { body: "readonly groups = [{ title: 'Navigation', items: [{ keys: 'mod+k', label: 'Command palette' }, { keys: '?', label: 'Shortcuts' }] }]" },
    },
  },
  {
    components: ['session-warning'],
    notes: 'Shows how long the session still lasts. Your server ends the session; pass a new remainingSeconds when it gives more time. The countdown follows the clock, so it is right after a computer slept, and it is announced at 60, 30, 10 and 0 seconds. The warning opens over other dialogs, and Escape does not close it.',
    markup: `<SessionWarning open={open} remainingSeconds={60} onExtend={() => setOpen(false)} onSignOut={() => setOpen(false)} />`,
    variants: {
      web: `<SessionWarning id="session-warning" remaining-seconds="60"></SessionWarning>`,
      remix: `<SessionWarning open={open} remainingSeconds={60} onExtend={() => { open = false; handle.update() }} />`,
      vue: `<SessionWarning :open="open" :remainingSeconds="60" :onExtend="extend" />`,
      svelte: `<SessionWarning {open} remainingSeconds={60} onExtend={() => { open = false }} />`,
      solid: `<SessionWarning open={open()} remainingSeconds={60} onExtend={() => { setOpen(false) }} />`,
      angular: `<SessionWarning [open]="open" [remainingSeconds]="60" (extend)="open = false" />`,
    },
    variantSetup: {
      web: { body: "const warning = document.getElementById('session-warning')\nwarning.addEventListener('um-extend', () => { warning.open = false })" },
      remix: { body: 'let open = false' },
      react: { imports: ["import { useState } from 'react'"], body: 'const [open, setOpen] = useState(false)' },
      vue: { imports: ["import { ref } from 'vue'"], body: 'const open = ref(false)\nconst extend = () => { open.value = false }' },
      svelte: { body: 'let open = $state(false)' },
      solid: { imports: ["import { createSignal } from 'solid-js'"], body: 'const [open, setOpen] = createSignal(false)' },
      angular: { body: 'open = false' },
    },
  },
  {
    components: ['cookie-consent'],
    notes: 'Accept and reject look the same and take one press each. Optional categories start switched off. With storageKey the choice is kept in localStorage and the window asks once; read it with readCookieConsent from @umstack/core before you load optional scripts. Check your texts and categories with a lawyer.',
    markup: `<CookieConsent storageKey="cookie-choice" policyHref="/cookies" onSave={(_preferences, choice) => console.log(choice)} />`,
    variants: {
      web: `<CookieConsent id="cookies" storage-key="cookie-choice" policy-href="/cookies"></CookieConsent>`,
      vue: `<CookieConsent storageKey="cookie-choice" policyHref="/cookies" :onSave="save" />`,
      angular: `<CookieConsent storageKey="cookie-choice" policyHref="/cookies" (save)="save($event.choice)" />`,
    },
    variantSetup: {
      web: { body: "document.getElementById('cookies')?.addEventListener('um-save', event => console.log(event.detail.choice))" },
      vue: { body: 'const save = (_preferences: Record<string, boolean>, choice: string) => console.log(choice)' },
      angular: { body: 'save(choice: string) { console.log(choice) }' },
    },
  },
  {
    components: ['notification-center'],
    notes: 'Messages behind a button with the number of unread ones. When you handle a change, update items yourself. Without a handler, React, Vue, Svelte, Solid and Remix remember the change until the page closes; Web and Angular always leave items to you.',
    markup: `<NotificationCenter items={items} onMarkAllRead={() => console.log('all read')} />`,
    variants: {
      web: `<NotificationCenter id="notifications"></NotificationCenter>`,
      angular: `<NotificationCenter [items]="items" (markAllRead)="markAll()" />`,
    },
    variantSetup: {
      web: { body: "document.getElementById('notifications').items = [{ id: '1', title: 'Gradebook updated', group: 'Today', read: false }]" },
      react: { body: "const items = [{ id: '1', title: 'Gradebook updated', group: 'Today', read: false }]" },
      remix: { body: "const items = [{ id: '1', title: 'Gradebook updated', group: 'Today', read: false }]" },
      vue: { body: "const items = [{ id: '1', title: 'Gradebook updated', group: 'Today', read: false }]" },
      svelte: { body: "const items = [{ id: '1', title: 'Gradebook updated', group: 'Today', read: false }]" },
      solid: { body: "const items = [{ id: '1', title: 'Gradebook updated', group: 'Today', read: false }]" },
      angular: { body: "readonly items = [{ id: '1', title: 'Gradebook updated', group: 'Today', read: false }]\nmarkAll() { console.log('all read') }" },
    },
  },
  {
    components: ['swipe-actions'],
    notes: 'Actions behind a row, revealed by a swipe and always available in a menu. Name the menu button after its row with menuLabel. Set destructive for actions that delete.',
    markup: `<SwipeActions trailingActions={trailing} onAction={id => console.log(id)}>
  <div>Algebra homework</div>
</SwipeActions>`,
    variants: {
      web: `<SwipeActions id="swipe-row">
  <div>Algebra homework</div>
</SwipeActions>`,
      angular: `<SwipeActions [trailingActions]="trailing" (action)="run($event.id)">
  <div>Algebra homework</div>
</SwipeActions>`,
    },
    variantSetup: {
      web: { body: "document.getElementById('swipe-row').trailingActions = [{ id: 'archive', label: 'Archive' }, { id: 'delete', label: 'Delete', destructive: true }]" },
      react: { body: "const trailing = [{ id: 'archive', label: 'Archive' }, { id: 'delete', label: 'Delete', destructive: true }]" },
      remix: { body: "const trailing = [{ id: 'archive', label: 'Archive' }, { id: 'delete', label: 'Delete', destructive: true }]" },
      vue: { body: "const trailing = [{ id: 'archive', label: 'Archive' }, { id: 'delete', label: 'Delete', destructive: true }]" },
      svelte: { body: "const trailing = [{ id: 'archive', label: 'Archive' }, { id: 'delete', label: 'Delete', destructive: true }]" },
      solid: { body: "const trailing = [{ id: 'archive', label: 'Archive' }, { id: 'delete', label: 'Delete', destructive: true }]" },
      angular: { body: "readonly trailing = [{ id: 'archive', label: 'Archive' }, { id: 'delete', label: 'Delete', destructive: true }]\nrun(id: string) { console.log(id) }" },
    },
  },
  {
    components: ['pull-to-refresh'],
    notes: 'Loads new data after a pull on a touch screen or a press on the refresh button. Return a promise from the refresh callback (refreshAction in Angular) to keep the indicator until the data is there.',
    markup: `<PullToRefresh showRefreshButton onRefresh={() => console.log('refresh')}>
  <div>Course feed</div>
</PullToRefresh>`,
    variants: {
      web: `<PullToRefresh id="feed" show-refresh-button>
  <div>Course feed</div>
</PullToRefresh>`,
      angular: `<PullToRefresh [showRefreshButton]="true" (refresh)="refresh()">
  <div>Course feed</div>
</PullToRefresh>`,
    },
    variantSetup: {
      web: { body: "document.getElementById('feed')?.addEventListener('um-refresh', () => console.log('refresh'))" },
      angular: { body: "refresh() { console.log('refresh') }" },
    },
  },
]
