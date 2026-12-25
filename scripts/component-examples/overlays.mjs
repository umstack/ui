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
    notes: 'Use the header and body for the native dialog’s accessible name and description. The opener receives focus again after dismissal when it remains connected. Pass movable for a draggable window (with Arrow-key movement and Home reset), fullScreenOnMobile for phone full-screen layout, nonModal to keep the page interactive, or queue to serialize dialogs through the shared overlay queue.',
  }),
  dialogExample({
    component: 'Drawer',
    components: ['drawer', 'drawer-header', 'drawer-body', 'drawer-footer'],
    title: 'Course information',
    body: 'Two sections are available this term.',
    notes: 'Name the drawer through its header and keep its content and actions inside the body and footer. Controlled owners should accept a close request by updating visibility. Pass nonModal for a non-blocking side panel that leaves the page behind interactive, or queue to serialize modal drawers through the shared overlay queue.',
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
    notes: 'Commands are data. Handle the chosen value in the action callback: the palette has already closed and restored focus by then. hotkey has no default, and mod means Cmd on Apple devices and Ctrl elsewhere. A command’s shortcut is only a hint, so bind that key in your application. Add children and pageTitle on an item for nested pages (Backspace/Escape returns to the parent page), and pass showRecent and allowFavorites for Recent and Favourites sections. For server results, pass filter={false}, update items when the query changes and set loading while a request runs. See docs/components/command-palette.md for matching, controlled visibility and the per-framework names.',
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
    markup: `<ToastRegion placement="bottom-right">
  <Toast title="Course saved" color="success" duration={0}>You can continue editing.</Toast>
</ToastRegion>`,
    variants: {
      angular: `<ToastRegion placement="bottom-right">
  <Toast color="success" duration={0}><strong title>Course saved</strong>You can continue editing.</Toast>
</ToastRegion>`,
      web: `<ToastRegion placement="bottom-right" label="Course notifications">
  <Toast title="Course saved" color="success" description="You can continue editing." duration="0"></Toast>
</ToastRegion>`,
      remix: `<ToastRegion setup={{ placement: 'bottom-right' }} label="Course notifications">
  <Toast title="Course saved" setup={{ color: 'success' }} duration={0}>You can continue editing.</Toast>
</ToastRegion>`,
      vue: `<ToastRegion placement="bottom-right">
  <Toast color="success" duration={0}>
    <template #title>Course saved</template>
    You can continue editing.
  </Toast>
</ToastRegion>`,
      svelte: `<ToastRegion placement="bottom-right">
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
      web: `<button id="save-toast" type="button">Save</button>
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
  {
    components: ['confirm-popover'],
    notes: 'Small anchored confirmation bubble next to the trigger button. Focus starts on the safer Cancel button, Escape closes the bubble without confirming, and focus returns to the trigger.',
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
    notes: 'Contextual action bar for selected table or list rows. Renders when count > 0, announces count changes politely, and supports Select all, Clear selection, and Escape.',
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
    notes: 'Persistent save/discard bar shown when dirty is true. Supports async saving state and error announcements.',
    markup: `<UnsavedChangesBar dirty={dirty} placement="inline" onSave={() => setDirty(false)} onDiscard={() => setDirty(false)} />`,
    variants: {
      web: `<UnsavedChangesBar id="unsaved-bar" dirty placement="inline"></UnsavedChangesBar>`,
      remix: `<UnsavedChangesBar dirty={dirty} placement="inline" onSave={() => { dirty = false; handle.update() }} onDiscard={() => { dirty = false; handle.update() }} />`,
      vue: `<UnsavedChangesBar :dirty="dirty" placement="inline" :onSave="clear" :onDiscard="clear" />`,
      svelte: `<UnsavedChangesBar {dirty} placement="inline" onSave={() => { dirty = false }} onDiscard={() => { dirty = false }} />`,
      solid: `<UnsavedChangesBar dirty={dirty()} placement="inline" onSave={() => setDirty(false)} onDiscard={() => setDirty(false)} />`,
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
    notes: 'Shows offline, reconnecting, and transient back-online states. Follows navigator.onLine automatically when status is omitted and reuses ToastTimer for hover/focus-paused auto-dismiss.',
    markup: `<ConnectionBar status="offline" placement="inline" onRetry={() => console.log('retry')} />`,
    variants: {
      web: `<ConnectionBar status="offline" placement="inline"></ConnectionBar>`,
      angular: `<ConnectionBar status="offline" placement="inline" (retry)="retry()" />`,
    },
    variantSetup: {
      angular: { body: "retry() { console.log('retry') }" },
    },
  },
  {
    components: ['shortcut-sheet'],
    notes: 'Keyboard shortcut reference dialog opened with ? (customizable via hotkey, or false to disable) and filterable with Ukrainian-aware search.',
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
    notes: 'Alert dialog showing time remaining before session expiry with Stay signed in and Sign out actions. Tracks a real wall-clock deadline and announces milestones at 60s, 30s, 10s, and 0s.',
    markup: `<SessionWarning open={open} remainingSeconds={60} onExtend={() => setOpen(false)} onSignOut={() => setOpen(false)} />`,
    variants: {
      web: `<SessionWarning id="session-warning" remaining-seconds="60"></SessionWarning>`,
      remix: `<SessionWarning open={open} remainingSeconds={60} onExtend={() => { open = false; handle.update() }} />`,
      vue: `<SessionWarning :open="open" :remainingSeconds="60" :onExtend="extend" />`,
      svelte: `<SessionWarning {open} remainingSeconds={60} onExtend={() => { open = false }} />`,
      solid: `<SessionWarning open={open()} remainingSeconds={60} onExtend={() => setOpen(false)} />`,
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
    notes: 'Cookie choice window with visually equal Accept all and Reject all buttons, expandable per-category toggles (with required essential category locked on), and optional localStorage persistence.',
    markup: `<CookieConsent open={open} onOpenChange={setOpen} onSave={(_prefs, choice) => console.log(choice)} />`,
    variants: {
      web: `<CookieConsent id="cookies"></CookieConsent>`,
      remix: `<CookieConsent open={open} onOpenChange={setOpen} onSave={(_prefs, choice) => console.log(choice)} />`,
      vue: `<CookieConsent :open="open" :onOpenChange="next => { open = next }" :onSave="save" />`,
      svelte: `<CookieConsent {open} onOpenChange={next => { open = next }} onSave={(_prefs, choice) => console.log(choice)} />`,
      solid: `<CookieConsent open={open()} onOpenChange={setOpen} onSave={(_prefs, choice) => console.log(choice)} />`,
      angular: `<CookieConsent [open]="open" (openChange)="open = $event" (save)="save($event.choice)" />`,
    },
    variantSetup: {
      web: { body: "document.getElementById('cookies')?.addEventListener('um-save', event => console.log(event.detail.choice))" },
      remix: { body: remixOpen },
      react: { imports: ["import { useState } from 'react'"], body: 'const [open, setOpen] = useState(false)' },
      vue: { imports: ["import { ref } from 'vue'"], body: 'const open = ref(false)\nconst save = (_prefs: Record<string, boolean>, choice: string) => console.log(choice)' },
      svelte: { body: 'let open = $state(false)' },
      solid: { imports: ["import { createSignal } from 'solid-js'"], body: 'const [open, setOpen] = createSignal(false)' },
      angular: { body: 'open = false\nsave(choice: string) { console.log(choice) }' },
    },
  },
  {
    components: ['notification-center'],
    notes: 'Anchored notification centre with unread count badge, All/Unread filter tabs, date/category grouping, Mark all as read, per-item read toggles, and optional dismiss.',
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
    notes: 'Row with pointer swipe-revealed leading/trailing actions paired with an accessible overflow menu (using CollectionController) that exposes the exact same actions to keyboard and screen-reader users.',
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
    notes: 'Pull-down-to-refresh container with resistance curve, async refreshing state, polite live status announcements, and a keyboard-accessible Refresh button alternative.',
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
