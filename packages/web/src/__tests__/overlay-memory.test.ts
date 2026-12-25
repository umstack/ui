import { afterEach, describe, expect, it } from 'vitest'
import '../register.js'

function trackGlobalListeners() {
  let active = 0
  const targets: EventTarget[] = [window, document]
  const originals = targets.map(target => ({
    target,
    add: target.addEventListener.bind(target),
    remove: target.removeEventListener.bind(target),
  }))

  const counts = new Map<EventTarget, Map<string, Set<EventListenerOrEventListenerObject>>>()
  for (const entry of originals) {
    counts.set(entry.target, new Map())
    entry.target.addEventListener = ((type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | AddEventListenerOptions) => {
      if (listener) {
        const byType = counts.get(entry.target)!
        let set = byType.get(type)
        if (!set) {
          set = new Set()
          byType.set(type, set)
        }
        if (!set.has(listener)) {
          set.add(listener)
          active++
        }
      }
      entry.add(type, listener, options)
    }) as typeof entry.target.addEventListener

    entry.target.removeEventListener = ((type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | EventListenerOptions) => {
      if (listener) {
        const set = counts.get(entry.target)?.get(type)
        if (set?.delete(listener)) active--
      }
      entry.remove(type, listener, options)
    }) as typeof entry.target.removeEventListener
  }

  return {
    get active() { return active },
    restore() {
      for (const entry of originals) {
        entry.target.addEventListener = entry.add
        entry.target.removeEventListener = entry.remove
      }
    },
  }
}

function patchDialogAndPopover(el: HTMLElement) {
  for (const dialog of el.querySelectorAll<HTMLDialogElement>('dialog')) {
    if (!dialog.showModal) {
      dialog.showModal = () => { dialog.setAttribute('open', '') }
    }
    if (!dialog.close) {
      dialog.close = (returnValue?: string) => {
        if (returnValue !== undefined) dialog.returnValue = returnValue
        dialog.removeAttribute('open')
        dialog.dispatchEvent(new Event('close'))
      }
    }
  }
  for (const pop of el.querySelectorAll<HTMLElement>('[popover]')) {
    if (!pop.showPopover) {
      pop.showPopover = () => {
        pop.setAttribute('data-popover-open', 'true')
        pop.dispatchEvent(new Event('toggle'))
      }
    }
    if (!pop.hidePopover) {
      pop.hidePopover = () => {
        pop.removeAttribute('data-popover-open')
        pop.dispatchEvent(new Event('toggle'))
      }
    }
  }
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('overlay 100-cycle leak check (jsdom)', () => {
  const dialogOverlays = [
    { name: 'um-modal', html: '<um-modal><um-modal-header>Title</um-modal-header><um-modal-body>Body</um-modal-body></um-modal>' },
    { name: 'um-drawer', html: '<um-drawer><um-drawer-header>Title</um-drawer-header><um-drawer-body>Body</um-drawer-body></um-drawer>' },
    { name: 'um-alert-dialog', html: '<um-alert-dialog><um-alert-dialog-header><um-alert-dialog-heading>Delete</um-alert-dialog-heading></um-alert-dialog-header><um-alert-dialog-body>Confirm</um-alert-dialog-body></um-alert-dialog>' },
    { name: 'um-command-palette', html: '<um-command-palette label="Search"></um-command-palette>' },
  ]

  for (const overlay of dialogOverlays) {
    it(`opens and closes ${overlay.name} 100 times without leaking global listeners or DOM nodes`, async () => {
      const tracker = trackGlobalListeners()
      const baselineNodes = document.body.querySelectorAll('*').length
      try {
        const host = document.createElement('div')
        host.innerHTML = overlay.html
        document.body.append(host)
        const el = host.firstElementChild as HTMLElement & { showModal?: () => void; close?: () => void }
        patchDialogAndPopover(host)

        for (let i = 0; i < 100; i++) {
          el.setAttribute('open', '')
          await Promise.resolve()
          el.removeAttribute('open')
          await Promise.resolve()
        }

        host.remove()
        await Promise.resolve()

        expect(tracker.active, `${overlay.name} leaked global event listeners`).toBe(0)
        expect(document.body.querySelectorAll('*').length).toBe(baselineNodes)
      } finally {
        tracker.restore()
      }
    })
  }

  const popoverOverlays = [
    { name: 'um-popover', html: '<um-popover><button slot="trigger" type="button">Open</button><div>Content</div></um-popover>' },
    { name: 'um-dropdown', html: '<um-dropdown><button slot="trigger" type="button">Menu</button><um-dropdown-item>Action</um-dropdown-item></um-dropdown>' },
    { name: 'um-tooltip', html: '<um-tooltip content="Hint"><button type="button">Hover</button></um-tooltip>' },
  ]

  for (const overlay of popoverOverlays) {
    it(`toggles ${overlay.name} 100 times without leaking global listeners or DOM nodes`, async () => {
      const tracker = trackGlobalListeners()
      const baselineNodes = document.body.querySelectorAll('*').length
      try {
        const host = document.createElement('div')
        host.innerHTML = overlay.html
        document.body.append(host)
        const el = host.firstElementChild as HTMLElement
        patchDialogAndPopover(host)

        for (let i = 0; i < 100; i++) {
          el.setAttribute('open', '')
          await Promise.resolve()
          el.removeAttribute('open')
          await Promise.resolve()
        }

        host.remove()
        await Promise.resolve()

        expect(tracker.active, `${overlay.name} leaked global event listeners`).toBe(0)
        expect(document.body.querySelectorAll('*').length).toBe(baselineNodes)
      } finally {
        tracker.restore()
      }
    })
  }
})
