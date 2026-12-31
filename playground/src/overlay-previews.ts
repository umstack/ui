import type { CommandItem, UmCommandPalette } from '@umstack/web'
import { commands } from './catalog-example-data'
import { mountRemixDialog } from './remix-dialogs'
import { item, section, showcase } from './showcase'

/* ── Modal ────────────────────────────────────── */

export function modalPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Remix lifecycle', '<div id="remix-modal-demo"></div>'),
    section('Open modals', [
      `<button class="showcase__trigger" data-modal="modal-default">Default (md)</button>`,
      `<button class="showcase__trigger" data-modal="modal-blur">Blur backdrop</button>`,
      `<button class="showcase__trigger" data-modal="modal-lg">Large (lg)</button>`,
      `<button class="showcase__trigger" data-modal="modal-full">Fullscreen</button>`,
      `<button class="showcase__trigger" data-modal="modal-mobile-full">Full-screen on phone</button>`,
      `<button class="showcase__trigger" data-modal="modal-movable">Movable window</button>`,
      `<button class="showcase__trigger" id="modal-queue-trigger">Open 2 queued dialogs</button>`,
    ].join('')),
    `<um-modal id="modal-default" size="md" backdrop="opaque">
      <um-modal-header>Default Modal</um-modal-header>
      <um-modal-body><p>This is a standard modal with an opaque backdrop. Press Escape or click the backdrop to close.</p></um-modal-body>
      <um-modal-footer>
        <um-button variant="light" color="default" size="sm" class="modal-close-action">Cancel</um-button>
        <um-button variant="solid" color="primary" size="sm" class="modal-close-action">Confirm</um-button>
      </um-modal-footer>
    </um-modal>`,
    `<um-modal id="modal-blur" size="md" backdrop="blur">
      <um-modal-header>Blur Backdrop</um-modal-header>
      <um-modal-body><p>This modal uses a blur backdrop with reduced opacity overlay and a backdrop-filter blur effect.</p></um-modal-body>
      <um-modal-footer>
        <um-button variant="solid" color="primary" size="sm" class="modal-close-action">Got it</um-button>
      </um-modal-footer>
    </um-modal>`,
    `<um-modal id="modal-lg" size="lg" backdrop="opaque">
      <um-modal-header>Large Modal</um-modal-header>
      <um-modal-body><p>This modal uses the large (lg) size preset. Useful for forms and detailed content.</p></um-modal-body>
      <um-modal-footer>
        <um-button variant="solid" color="primary" size="sm" class="modal-close-action">Close</um-button>
      </um-modal-footer>
    </um-modal>`,
    `<um-modal id="modal-full" size="full" backdrop="opaque">
      <um-modal-header>Fullscreen Modal</um-modal-header>
      <um-modal-body><p>This modal covers the entire viewport. Ideal for immersive content or mobile experiences.</p></um-modal-body>
      <um-modal-footer>
        <um-button variant="solid" color="primary" size="sm" class="modal-close-action">Close</um-button>
      </um-modal-footer>
    </um-modal>`,
    `<um-modal id="modal-mobile-full" size="md" full-screen-on-mobile backdrop="opaque">
      <um-modal-header>Full-Screen on Phones</um-modal-header>
      <um-modal-body><p>Normal dialog on desktop; automatically expands to a full-screen dialog on narrow phone viewports (&lt; 640px).</p></um-modal-body>
      <um-modal-footer>
        <um-button variant="solid" color="primary" size="sm" class="modal-close-action">Close</um-button>
      </um-modal-footer>
    </um-modal>`,
    `<um-modal id="modal-movable" size="sm" movable non-modal>
      <um-modal-header>Movable Window</um-modal-header>
      <um-modal-body><p>Drag this header with mouse/touch, or focus the header and use Arrow keys (Shift+Arrow for larger steps, Home to reset).</p></um-modal-body>
      <um-modal-footer>
        <um-button variant="solid" color="primary" size="sm" class="modal-close-action">Close</um-button>
      </um-modal-footer>
    </um-modal>`,
    `<um-modal id="modal-queue-1" size="sm" queue>
      <um-modal-header>Queued Dialog 1 of 2</um-modal-header>
      <um-modal-body><p>Close this dialog to automatically open the second queued dialog. Two queued dialogs never open simultaneously.</p></um-modal-body>
      <um-modal-footer>
        <um-button variant="solid" color="primary" size="sm" class="modal-close-action">Continue to #2</um-button>
      </um-modal-footer>
    </um-modal>`,
    `<um-modal id="modal-queue-2" size="sm" queue>
      <um-modal-header>Queued Dialog 2 of 2</um-modal-header>
      <um-modal-body><p>Opened automatically once dialog #1 closed.</p></um-modal-body>
      <um-modal-footer>
        <um-button variant="solid" color="primary" size="sm" class="modal-close-action">Done</um-button>
      </um-modal-footer>
    </um-modal>`,
  )

  c.querySelector('#modal-queue-trigger')?.addEventListener('click', () => {
    c.querySelector('#modal-queue-1')?.setAttribute('open', '')
    c.querySelector('#modal-queue-2')?.setAttribute('open', '')
  })

  // Wire up trigger buttons to open modals
  c.querySelectorAll<HTMLButtonElement>('[data-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modalId = btn.dataset.modal!
      const modal = c.querySelector<HTMLElement>(`#${modalId}`)
      if (modal) modal.setAttribute('open', '')
    })
  })

  // Wire up close buttons inside modals
  c.querySelectorAll<HTMLElement>('.modal-close-action').forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('um-modal')
      if (modal) modal.removeAttribute('open')
    })
  })

  // Listen for backdrop/escape close events
  c.querySelectorAll('um-modal').forEach(modal => {
    modal.addEventListener('um-open-change', ((e: CustomEvent) => {
      if (!e.detail.open) modal.removeAttribute('open')
    }) as EventListener)
  })
  return mountRemixDialog(c.querySelector('#remix-modal-demo')!, 'modal')
}

/* ── Drawer ───────────────────────────────────── */

export function drawerPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Remix lifecycle', '<div id="remix-drawer-demo"></div>'),
    section('Open drawers', [
      `<button class="showcase__trigger" data-drawer="drawer-right">Right drawer</button>`,
      `<button class="showcase__trigger" data-drawer="drawer-left">Left drawer</button>`,
      `<button class="showcase__trigger" data-drawer="drawer-inspector">Non-blocking side panel</button>`,
    ].join('')),
    `<um-drawer id="drawer-right" placement="right" size="md">
      <um-drawer-header>Right Drawer</um-drawer-header>
      <um-drawer-body><p>This drawer slides in from the right.</p></um-drawer-body>
      <um-drawer-footer>
        <um-button variant="solid" color="primary" size="sm" class="drawer-close-action">Close</um-button>
      </um-drawer-footer>
    </um-drawer>`,
    `<um-drawer id="drawer-left" placement="left" size="md">
      <um-drawer-header>Left Drawer</um-drawer-header>
      <um-drawer-body><p>This drawer slides in from the left.</p></um-drawer-body>
      <um-drawer-footer>
        <um-button variant="solid" color="primary" size="sm" class="drawer-close-action">Close</um-button>
      </um-drawer-footer>
    </um-drawer>`,
    `<um-drawer id="drawer-inspector" placement="right" size="sm" non-modal>
      <um-drawer-header>Non-Blocking Side Panel</um-drawer-header>
      <um-drawer-body><p>This panel does not block or lock scrolling on the page behind it. Press Escape or Close to dismiss.</p></um-drawer-body>
      <um-drawer-footer>
        <um-button variant="solid" color="primary" size="sm" class="drawer-close-action">Close</um-button>
      </um-drawer-footer>
    </um-drawer>`,
  )

  c.querySelectorAll<HTMLButtonElement>('[data-drawer]').forEach(btn => {
    btn.addEventListener('click', () => {
      const drawerId = btn.dataset.drawer!
      const drawer = c.querySelector<HTMLElement>(`#${drawerId}`)
      if (drawer) drawer.setAttribute('open', '')
    })
  })

  c.querySelectorAll<HTMLElement>('.drawer-close-action').forEach(btn => {
    btn.addEventListener('click', () => {
      const drawer = btn.closest('um-drawer')
      if (drawer) drawer.removeAttribute('open')
    })
  })

  c.querySelectorAll('um-drawer').forEach(drawer => {
    drawer.addEventListener('um-open-change', ((e: CustomEvent) => {
      if (!e.detail.open) drawer.removeAttribute('open')
    }) as EventListener)
  })
  return mountRemixDialog(c.querySelector('#remix-drawer-demo')!, 'drawer')
}

export function alertDialogPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Confirmation', `<button type="button" id="web-alert-open" class="showcase__trigger">Delete draft</button>
      <um-alert-dialog id="web-alert" initial-focus="#web-alert-cancel">
        <um-alert-dialog-heading>Delete this draft?</um-alert-dialog-heading>
        <um-alert-dialog-body>This example requires an explicit choice.</um-alert-dialog-body>
        <um-alert-dialog-footer><button id="web-alert-cancel" type="button" data-dialog-close="cancel">Cancel</button><button type="button" data-dialog-close="delete">Delete</button></um-alert-dialog-footer>
      </um-alert-dialog>
      <output id="web-alert-result" aria-live="polite"></output>`),
    section('Remix lifecycle', '<div id="remix-alert-demo"></div>'),
  )
  const dialog = c.querySelector('#web-alert')!
  c.querySelector('#web-alert-open')!.addEventListener('click', () => dialog.setAttribute('open', ''))
  dialog.addEventListener('um-close', event => {
    c.querySelector('#web-alert-result')!.textContent = (event as CustomEvent).detail.returnValue === 'delete' ? 'Draft deleted' : 'Draft kept'
  })
  return mountRemixDialog(c.querySelector('#remix-alert-demo')!, 'alert-dialog')
}

/* ── Command palette ──────────────────────────── */

const ukrainianCommands: CommandItem[] = [
  { value: 'journal', label: 'Журнал оцінок', section: 'Перейти', keywords: ['бали'], icon: 'M5 4h14v16H5ZM9 4v16' },
  { value: 'schedule', label: 'Розклад занять', section: 'Перейти', shortcut: 'mod+shift+r' },
  { value: 'gallery', label: 'Галерея робіт', section: 'Перейти', description: 'Знайдеться і за словом «ґалерея»' },
  { value: 'object', label: "Об'єднати групи", section: 'Дії' },
]

export function commandPalettePreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Commands and shortcuts', `<button type="button" class="showcase__trigger" aria-haspopup="dialog" data-palette="palette-default">Open commands</button>
      <p>Or press Cmd/Ctrl + Shift + L. Includes nested pages, recent history, and favourites.</p>
      <um-command-palette id="palette-default" hotkey="mod+shift+l" show-recent allow-favorites label="Course commands"></um-command-palette>
      <output aria-live="polite">No command yet</output>`),
    section('Results from a server', `<button type="button" class="showcase__trigger" aria-haspopup="dialog" data-palette="palette-async">Search the server</button>
      <um-command-palette id="palette-async" filter="false" label="Server commands" empty-content="Nothing matches this search"></um-command-palette>
      <output aria-live="polite">No command yet</output>`),
    section('Stay open', `<button type="button" class="showcase__trigger" aria-haspopup="dialog" data-palette="palette-stay">Run several commands</button>
      <um-command-palette id="palette-stay" keep-open label="Repeated commands"></um-command-palette>
      <output aria-live="polite">No command yet</output>`),
    section('Ukrainian', `<button type="button" class="showcase__trigger" aria-haspopup="dialog" data-palette="palette-uk">Відкрити команди</button>
      <um-command-palette id="palette-uk" lang="uk" locale="uk" label="Команди курсу" placeholder="Знайти команду…" empty-content="Команд не знайдено" loading-content="Завантаження…" close-label="Закрити"></um-command-palette>
      <output aria-live="polite">Команду ще не вибрано</output>`),
    section('Remix', '<div id="remix-command-palette-demo"></div>'),
  )
  const palettes = [...c.querySelectorAll<UmCommandPalette>('um-command-palette')]
  for (const palette of palettes) {
    const ukrainian = palette.id === 'palette-uk'
    palette.items = ukrainian ? ukrainianCommands : commands
    if (ukrainian) palette.formatResults = count => `Знайдено команд: ${count}`
    c.querySelector(`[data-palette="${palette.id}"]`)!.addEventListener('click', () => palette.showModal())
    palette.addEventListener('um-action', event => {
      const { item } = (event as CustomEvent<{ item: CommandItem }>).detail
      palette.parentElement!.querySelector('output')!.textContent = ukrainian ? `Виконано: ${item.label}` : `Ran: ${item.label}`
    })
  }

  const remote = palettes[1]!
  let request: ReturnType<typeof setTimeout> | undefined
  remote.addEventListener('um-query-change', event => {
    const query = (event as CustomEvent<{ query: string }>).detail.query.trim().toLowerCase()
    clearTimeout(request)
    remote.setAttribute('loading', '')
    request = setTimeout(() => {
      remote.items = commands.filter(item => item.label.toLowerCase().includes(query))
      remote.removeAttribute('loading')
    }, 400)
  })

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-command-palette').then(({ mountRemixCommandPalette }) => {
    if (!disposed) dispose = mountRemixCommandPalette(c.querySelector('#remix-command-palette-demo')!)
  })
  return () => {
    disposed = true
    clearTimeout(request)
    dispose?.()
  }
}

/* ── Popover ──────────────────────────────────── */

export function popoverPreview(c: HTMLElement) {
  const PLACEMENTS = ['top', 'bottom', 'left', 'right'] as const

  c.innerHTML = showcase(
    section('Placements',
      PLACEMENTS.map(p =>
        item(p, `<um-popover placement="${p}">
          <um-button variant="flat" size="sm">${p}</um-button>
          <div style="padding:12px;max-width:200px"><p style="margin:0">Popover placed on the <b>${p}</b>.</p></div>
        </um-popover>`)
      ).join('')
    ),
    section('With arrow',
      item('arrow', `<um-popover placement="top" show-arrow>
        <um-button variant="flat" size="sm">With arrow</um-button>
        <div style="padding:12px;max-width:200px"><p style="margin:0">Popover with an arrow pointing to the trigger.</p></div>
      </um-popover>`)
    ),
    section('Rich content',
      `<um-popover placement="bottom">
        <um-button variant="solid" color="primary" size="sm">Settings</um-button>
        <div style="padding:16px;max-width:240px;display:flex;flex-direction:column;gap:8px">
          <strong>Profile</strong>
          <p style="margin:0;color:var(--um-default-600)">Manage your account preferences.</p>
          <um-button variant="flat" color="primary" size="sm">Open</um-button>
        </div>
      </um-popover>`
    ),
  )
}

/* ── Tooltip ──────────────────────────────────── */

export function tooltipPreview(c: HTMLElement) {
  const COLORS = ['default', 'primary', 'secondary', 'success', 'warning', 'danger'] as const

  c.innerHTML = showcase(
    section('Default',
      `<um-tooltip content="This is a tooltip">
        <um-button variant="flat" color="primary">Hover me</um-button>
      </um-tooltip>`
    ),
    section('Placements', [
      item('top', `<um-tooltip content="Top tooltip" placement="top">
        <um-button variant="flat" size="sm">Top</um-button>
      </um-tooltip>`),
      item('bottom', `<um-tooltip content="Bottom tooltip" placement="bottom">
        <um-button variant="flat" size="sm">Bottom</um-button>
      </um-tooltip>`),
      item('left', `<um-tooltip content="Left tooltip" placement="left">
        <um-button variant="flat" size="sm">Left</um-button>
      </um-tooltip>`),
      item('right', `<um-tooltip content="Right tooltip" placement="right">
        <um-button variant="flat" size="sm">Right</um-button>
      </um-tooltip>`),
    ].join('')),
    section('Colors',
      COLORS.map(color =>
        item(color, `<um-tooltip content="${color} tooltip" color="${color}">
          <um-button variant="flat" size="sm">${color}</um-button>
        </um-tooltip>`)
      ).join('')
    ),
    section('With arrow', [
      item('arrow', `<um-tooltip content="With an arrow" show-arrow>
        <um-button variant="flat" size="sm">arrow</um-button>
      </um-tooltip>`),
    ].join('')),
    section('Delay',
      item('500ms', `<um-tooltip content="Appears after 500ms" delay="500">
        <um-button variant="flat" size="sm">Slow</um-button>
      </um-tooltip>`)
    ),
    section('Disabled',
      item('disabled', `<um-tooltip content="You won't see me" is-disabled>
        <um-button variant="flat" size="sm">No tooltip</um-button>
      </um-tooltip>`)
    ),
  )
}

/* ── Dropdown ─────────────────────────────────── */

export function dropdownPreview(c: HTMLElement) {
  c.innerHTML = showcase(
    section('Default',
      `<um-dropdown>
        Menu
        <um-dropdown-item>New file</um-dropdown-item>
        <um-dropdown-item>Copy link</um-dropdown-item>
        <um-dropdown-item>Edit</um-dropdown-item>
        <um-dropdown-item danger>Delete</um-dropdown-item>
      </um-dropdown>`
    ),
    section('Placements', [
      item('bottom', `<um-dropdown placement="bottom">
        Bottom
        <um-dropdown-item>Item 1</um-dropdown-item>
        <um-dropdown-item>Item 2</um-dropdown-item>
      </um-dropdown>`),
      item('top', `<um-dropdown placement="top">
        Top
        <um-dropdown-item>Item 1</um-dropdown-item>
        <um-dropdown-item>Item 2</um-dropdown-item>
      </um-dropdown>`),
      item('right', `<um-dropdown placement="right">
        Right
        <um-dropdown-item>Item 1</um-dropdown-item>
        <um-dropdown-item>Item 2</um-dropdown-item>
      </um-dropdown>`),
    ].join('')),
    section('With disabled items',
      `<um-dropdown>
        Actions
        <um-dropdown-item>Enabled</um-dropdown-item>
        <um-dropdown-item disabled>Disabled</um-dropdown-item>
        <um-dropdown-item>Another enabled</um-dropdown-item>
        <um-dropdown-item danger>Delete</um-dropdown-item>
      </um-dropdown>`
    ),
  )
}
