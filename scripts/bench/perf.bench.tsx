/** @jsxImportSource @remix-run/component */
import { performance } from 'node:perf_hooks'
import { afterEach, describe, it } from 'vitest'
import { createRoot } from '@remix-run/component'
import {
  AutocompleteController,
  AutocompleteState,
  CalendarState,
  CollectionController,
  bindHotkey,
  observeInteractOutside,
} from '@umstack/core'
import type { AutocompleteItem } from '@umstack/core'
import '@umstack/web'
import {
  Autocomplete as RemixAutocomplete,
  Button as RemixButton,
  Calendar as RemixCalendar,
  Input as RemixInput,
  Tab as RemixTab,
  TabList as RemixTabList,
  TabPanel as RemixTabPanel,
  Table as RemixTable,
  TableBody as RemixTableBody,
  TableCell as RemixTableCell,
  TableColumn as RemixTableColumn,
  TableHeader as RemixTableHeader,
  TableRow as RemixTableRow,
  Tabs as RemixTabs,
  Tooltip as RemixTooltip,
} from '@umstack/remix'

// Minimal ResizeObserver & Popover polyfills for jsdom benchmark harnesses
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
}
if (!HTMLElement.prototype.showPopover) {
  HTMLElement.prototype.showPopover = function () {
    this.setAttribute('data-bench-popover-open', '')
  }
  HTMLElement.prototype.hidePopover = function () {
    this.removeAttribute('data-bench-popover-open')
  }
  HTMLElement.prototype.togglePopover = function () {
    if (this.hasAttribute('data-bench-popover-open')) {
      this.hidePopover()
      return false
    }
    this.showPopover()
    return true
  }
  const origMatches = Element.prototype.matches
  Element.prototype.matches = function (selector: string) {
    if (selector === ':popover-open') return this.hasAttribute('data-bench-popover-open')
    return origMatches.call(this, selector)
  }
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!
}

function measureMs(fn: () => void, runs = 5, warmup = 1): number {
  for (let i = 0; i < warmup; i++) fn()
  const times: number[] = []
  for (let i = 0; i < runs; i++) {
    const start = performance.now()
    fn()
    times.push(performance.now() - start)
  }
  return Number(median(times).toFixed(2))
}

function countDomCreated(fn: () => void): number {
  const origCreate = document.createElement.bind(document)
  const origCreateNS = document.createElementNS.bind(document)
  let count = 0
  document.createElement = ((tag: string, options?: ElementCreationOptions) => {
    count++
    return origCreate(tag, options)
  }) as typeof document.createElement
  document.createElementNS = ((ns: string | null, tag: string, options?: ElementCreationOptions) => {
    count++
    return origCreateNS(ns, tag, options)
  }) as typeof document.createElementNS
  try {
    fn()
  } finally {
    document.createElement = origCreate
    document.createElementNS = origCreateNS
  }
  return count
}

function countMutations(target: Node, fn: () => void): { records: number; addedNodes: number; removedNodes: number } {
  const observer = new MutationObserver(() => {})
  observer.observe(target, { childList: true, subtree: true, attributes: true })
  fn()
  const list = observer.takeRecords()
  observer.disconnect()
  let addedNodes = 0
  let removedNodes = 0
  for (const r of list) {
    addedNodes += r.addedNodes.length
    removedNodes += r.removedNodes.length
  }
  return { records: list.length, addedNodes, removedNodes }
}

function makeAutocompleteItems(n: number): AutocompleteItem[] {
  const sections = ['Alpha', 'Beta', 'Gamma', 'Delta']
  return Array.from({ length: n }, (_, i) => ({
    value: `item-${i}`,
    label: i % 17 === 0 ? `Café Option ${i}` : `Option ${i} Item`,
    section: sections[i % sections.length],
  }))
}

const results: Record<string, unknown> = {}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('core/web/remix benchmark suite', () => {
  it('1. Web DOM churn & node survival per attribute change', () => {
    const churn: Record<string, unknown> = {}

    // um-input
    const input = document.createElement('um-input')
    input.setAttribute('label', 'Email')
    input.setAttribute('value', 'a@b.com')
    document.body.append(input)
    const innerInputBefore = input.querySelector('input')
    let inputCreated = 0
    const inputMut = countMutations(input, () => {
      inputCreated = countDomCreated(() => {
        input.setAttribute('error-message', 'Invalid email')
        input.setAttribute('disabled', '')
        input.removeAttribute('disabled')
        input.setAttribute('placeholder', 'Enter email')
        input.setAttribute('color', 'danger')
      })
    })
    churn['um-input (5 attr changes)'] = {
      nodesCreated: inputCreated,
      inputSurvived: input.querySelector('input') === innerInputBefore,
      ...inputMut,
    }

    // um-number-input
    const num = document.createElement('um-number-input')
    num.setAttribute('label', 'Qty')
    num.setAttribute('value', '5')
    document.body.append(num)
    const innerNumBefore = num.querySelector('input')
    let numCreated = 0
    const numMut = countMutations(num, () => {
      numCreated = countDomCreated(() => {
        num.setAttribute('error-message', 'Too high')
        num.setAttribute('min', '0')
        num.setAttribute('max', '10')
        num.setAttribute('disabled', '')
        num.removeAttribute('disabled')
      })
    })
    churn['um-number-input (5 attr changes)'] = {
      nodesCreated: numCreated,
      inputSurvived: num.querySelector('input') === innerNumBefore,
      ...numMut,
    }

    // um-search-input
    const search = document.createElement('um-search-input')
    search.setAttribute('label', 'Search')
    document.body.append(search)
    const innerSearchBefore = search.querySelector('input')
    let searchCreated = 0
    const searchMut = countMutations(search, () => {
      searchCreated = countDomCreated(() => {
        search.setAttribute('error-message', 'Required')
        search.setAttribute('placeholder', 'Find...')
        search.setAttribute('disabled', '')
        search.removeAttribute('disabled')
        search.setAttribute('color', 'primary')
      })
    })
    churn['um-search-input (5 attr changes)'] = {
      nodesCreated: searchCreated,
      inputSurvived: search.querySelector('input') === innerSearchBefore,
      ...searchMut,
    }

    // um-textarea
    const textarea = document.createElement('um-textarea')
    textarea.setAttribute('label', 'Bio')
    document.body.append(textarea)
    const innerTaBefore = textarea.querySelector('textarea')
    let taCreated = 0
    const taMut = countMutations(textarea, () => {
      taCreated = countDomCreated(() => {
        textarea.setAttribute('label', 'Biography')
        textarea.setAttribute('label-placement', 'inside')
        textarea.setAttribute('error-message', 'Too short')
        textarea.setAttribute('rows', '5')
      })
    })
    churn['um-textarea (4 attr changes incl label/placement)'] = {
      nodesCreated: taCreated,
      textareaSurvived: textarea.querySelector('textarea') === innerTaBefore,
      ...taMut,
    }

    // um-progress (50 value ticks)
    const progress = document.createElement('um-progress')
    progress.setAttribute('label', 'Uploading')
    progress.setAttribute('show-value-label', '')
    progress.setAttribute('value', '0')
    document.body.append(progress)
    const innerProgBefore = progress.querySelector('progress')
    let progCreated = 0
    const progMut = countMutations(progress, () => {
      progCreated = countDomCreated(() => {
        for (let v = 1; v <= 50; v++) progress.setAttribute('value', String(v * 2))
      })
    })
    churn['um-progress (50 value ticks)'] = {
      nodesCreated: progCreated,
      progressSurvived: progress.querySelector('progress') === innerProgBefore,
      ...progMut,
    }

    // um-progress-circle (50 value ticks)
    const circle = document.createElement('um-progress-circle')
    circle.setAttribute('value', '0')
    circle.textContent = '0%'
    document.body.append(circle)
    const innerCircleBefore = circle.querySelector('progress')
    let circleCreated = 0
    const circleMut = countMutations(circle, () => {
      circleCreated = countDomCreated(() => {
        for (let v = 1; v <= 50; v++) circle.setAttribute('value', String(v * 2))
      })
    })
    churn['um-progress-circle (50 value ticks)'] = {
      nodesCreated: circleCreated,
      progressSurvived: circle.querySelector('progress') === innerCircleBefore,
      ...circleMut,
    }

    // um-spinner (4 attr changes)
    const spinner = document.createElement('um-spinner')
    spinner.setAttribute('label', 'Loading')
    document.body.append(spinner)
    const innerSpinBefore = spinner.querySelector('.spinner')
    let spinCreated = 0
    const spinMut = countMutations(spinner, () => {
      spinCreated = countDomCreated(() => {
        spinner.setAttribute('color', 'primary')
        spinner.setAttribute('size', 'lg')
        spinner.setAttribute('label', 'Still loading')
        spinner.setAttribute('disable-animation', '')
      })
    })
    churn['um-spinner (4 attr changes)'] = {
      nodesCreated: spinCreated,
      rootSurvived: spinner.querySelector('.spinner') === innerSpinBefore,
      ...spinMut,
    }

    // um-kbd (4 attr changes)
    const kbd = document.createElement('um-kbd')
    kbd.setAttribute('keys', 'command')
    kbd.textContent = 'K'
    document.body.append(kbd)
    const innerKbdBefore = kbd.querySelector('kbd')
    let kbdCreated = 0
    const kbdMut = countMutations(kbd, () => {
      kbdCreated = countDomCreated(() => {
        kbd.setAttribute('size', 'sm')
        kbd.setAttribute('size', 'lg')
        kbd.setAttribute('keys', 'command,shift')
        kbd.setAttribute('size', 'md')
      })
    })
    churn['um-kbd (4 attr changes)'] = {
      nodesCreated: kbdCreated,
      kbdSurvived: kbd.querySelector('kbd') === innerKbdBefore,
      nestedSpans: kbd.querySelectorAll('span').length,
      ...kbdMut,
    }

    // um-breadcrumb-item (4 attr changes)
    const crumbs = document.createElement('um-breadcrumbs')
    const crumb = document.createElement('um-breadcrumb-item')
    crumb.setAttribute('href', '/home')
    crumb.textContent = 'Home'
    crumbs.append(crumb)
    document.body.append(crumbs)
    const innerCrumbBefore = crumb.querySelector('li')
    let crumbCreated = 0
    const crumbMut = countMutations(crumb, () => {
      crumbCreated = countDomCreated(() => {
        crumb.setAttribute('href', '/dashboard')
        crumb.setAttribute('disabled', '')
        crumb.removeAttribute('disabled')
        crumb.setAttribute('separator', '/')
      })
    })
    churn['um-breadcrumb-item (4 attr changes)'] = {
      nodesCreated: crumbCreated,
      liSurvived: crumb.querySelector('li') === innerCrumbBefore,
      ...crumbMut,
    }

    results['1_web_dom_churn'] = churn
  })

  it('2. Global listeners & MutationObservers per instance', () => {
    const listeners: Record<string, unknown> = {}

    // Track document.addEventListener calls
    const origDocAdd = document.addEventListener.bind(document)
    let docAdds = 0
    document.addEventListener = ((...args: Parameters<typeof document.addEventListener>) => {
      docAdds++
      return origDocAdd(...args)
    }) as typeof document.addEventListener

    try {
      const target = document.createElement('div')
      document.body.append(target)

      docAdds = 0
      const cleanupsOutside = Array.from({ length: 500 }, () =>
        observeInteractOutside(() => [target], () => {}),
      )
      listeners['observeInteractOutside x500 docListeners'] = docAdds
      cleanupsOutside.forEach(fn => fn())

      docAdds = 0
      const cleanupsHotkey = Array.from({ length: 500 }, (_, i) =>
        bindHotkey(`mod+k`, () => { void i }),
      )
      listeners['bindHotkey x500 docListeners'] = docAdds
      cleanupsHotkey.forEach(fn => fn())
    } finally {
      document.addEventListener = origDocAdd
    }

    // Track MutationObserver creations
    const OrigMO = globalThis.MutationObserver
    let moCreated = 0
    globalThis.MutationObserver = class extends OrigMO {
      constructor(cb: MutationCallback) {
        super(cb)
        moCreated++
      }
    } as typeof MutationObserver

    try {
      // um-tooltip attr changes
      moCreated = 0
      const tip = document.createElement('um-tooltip')
      tip.setAttribute('content', 'Hello')
      tip.innerHTML = '<button>Hover</button>'
      document.body.append(tip)
      const tipMountMO = moCreated
      moCreated = 0
      for (let i = 0; i < 10; i++) {
        tip.setAttribute('content', `Tip ${i}`)
        tip.setAttribute('placement', i % 2 === 0 ? 'top' : 'bottom')
      }
      listeners['um-tooltip (mount MO, 20 attr-change MOs)'] = { mountMO: tipMountMO, attrChangeMO: moCreated }
      tip.remove()

      // um-listbox 500 items mount
      moCreated = 0
      const startLb = performance.now()
      const lb = document.createElement('um-listbox')
      lb.setAttribute('selection-mode', 'multiple')
      for (let i = 0; i < 500; i++) {
        const item = document.createElement('um-listbox-item')
        item.setAttribute('value', `k-${i}`)
        item.textContent = `Item ${i}`
        lb.append(item)
      }
      document.body.append(lb)
      const lbMs = Number((performance.now() - startLb).toFixed(2))
      listeners['um-listbox 500 items mount'] = { ms: lbMs, mutationObservers: moCreated }
      lb.remove()
    } finally {
      globalThis.MutationObserver = OrigMO
    }

    results['2_listeners_and_observers'] = listeners
  })

  it('3. Mount & update 500 instances in jsdom', () => {
    const mount500: Record<string, unknown> = {}

    // 500 um-input
    let inputs: HTMLElement[] = []
    mount500['um-input x500 mount (ms)'] = measureMs(() => {
      document.body.innerHTML = ''
      const frag = document.createDocumentFragment()
      inputs = Array.from({ length: 500 }, (_, i) => {
        const el = document.createElement('um-input')
        el.setAttribute('label', `Field ${i}`)
        el.setAttribute('value', `val-${i}`)
        frag.append(el)
        return el
      })
      document.body.append(frag)
    }, 3, 1)
    mount500['um-input x500 update error-message (ms)'] = measureMs(() => {
      for (let i = 0; i < inputs.length; i++) {
        inputs[i]!.setAttribute('error-message', `Err ${i}`)
      }
      for (let i = 0; i < inputs.length; i++) {
        inputs[i]!.removeAttribute('error-message')
      }
    }, 3, 1)
    document.body.innerHTML = ''

    // 500 um-progress
    let progs: HTMLElement[] = []
    mount500['um-progress x500 mount (ms)'] = measureMs(() => {
      document.body.innerHTML = ''
      const frag = document.createDocumentFragment()
      progs = Array.from({ length: 500 }, (_, i) => {
        const el = document.createElement('um-progress')
        el.setAttribute('value', String(i % 100))
        el.setAttribute('label', `Task ${i}`)
        frag.append(el)
        return el
      })
      document.body.append(frag)
    }, 3, 1)
    mount500['um-progress x500 update value (ms)'] = measureMs(() => {
      for (let i = 0; i < progs.length; i++) {
        progs[i]!.setAttribute('value', String((i + 37) % 100))
      }
    }, 5, 1)
    document.body.innerHTML = ''

    // 500 um-button
    let btns: HTMLElement[] = []
    mount500['um-button x500 mount (ms)'] = measureMs(() => {
      document.body.innerHTML = ''
      const frag = document.createDocumentFragment()
      btns = Array.from({ length: 500 }, (_, i) => {
        const el = document.createElement('um-button')
        el.setAttribute('color', 'primary')
        el.textContent = `Btn ${i}`
        frag.append(el)
        return el
      })
      document.body.append(frag)
    }, 3, 1)
    mount500['um-button x500 update disabled (ms)'] = measureMs(() => {
      for (let i = 0; i < btns.length; i++) btns[i]!.setAttribute('disabled', '')
      for (let i = 0; i < btns.length; i++) btns[i]!.removeAttribute('disabled')
    }, 3, 1)
    document.body.innerHTML = ''

    // 500 Remix Input
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    mount500['Remix Input x500 mount (ms)'] = measureMs(() => {
      root.render(<div />)
      root.flush()
      root.render(<div>{Array.from({ length: 500 }, (_, i) => <RemixInput key={i} label={`Field ${i}`} value={`val-${i}`} />)}</div>)
      root.flush()
    }, 3, 1)
    mount500['Remix Input x500 update errorMessage (ms)'] = measureMs(() => {
      root.render(<div>{Array.from({ length: 500 }, (_, i) => <RemixInput key={i} label={`Field ${i}`} value={`val-${i}`} errorMessage="Invalid" />)}</div>)
      root.flush()
      root.render(<div>{Array.from({ length: 500 }, (_, i) => <RemixInput key={i} label={`Field ${i}`} value={`val-${i}`} />)}</div>)
      root.flush()
    }, 3, 1)
    root.dispose()

    // 500 Remix Button
    const btnContainer = document.createElement('div')
    document.body.append(btnContainer)
    const btnRoot = createRoot(btnContainer)
    mount500['Remix Button x500 mount (ms)'] = measureMs(() => {
      btnRoot.render(<div />)
      btnRoot.flush()
      btnRoot.render(<div>{Array.from({ length: 500 }, (_, i) => <RemixButton key={i} setup={{ color: 'primary' }}>Btn {i}</RemixButton>)}</div>)
      btnRoot.flush()
    }, 3, 1)
    btnRoot.dispose()

    results['3_mount_and_update_500'] = mount500
  })

  it('4. Keystroke work in Autocomplete / Listbox / Menu (1,000 & 10,000 items)', () => {
    const hot: Record<string, unknown> = {}

    for (const size of [1000, 10000]) {
      const items = makeAutocompleteItems(size)
      const state = new AutocompleteState({ items, defaultOpen: true })
      hot[`Core AutocompleteState keystroke (${size} items, ms)`] = measureMs(() => {
        state.input('opt')
        state.window(0)
        state.input('opti')
        state.window(0)
        state.input('option 9')
        state.window(0)
      }, 5, 1)

      // AutocompleteController ArrowDown when virtualized
      const root = document.createElement('div')
      const input = document.createElement('input')
      const popup = document.createElement('div')
      const listbox = document.createElement('div')
      const values = document.createElement('span')
      root.append(input, popup, values)
      popup.append(listbox)
      document.body.append(root)
      const acState = new AutocompleteState({ items, defaultOpen: true, virtualized: true })
      const controller = new AutocompleteController(acState, { root, input, popup, listbox, values }, () => {
        acState.window(popup.scrollTop)
      })
      const abort = new AbortController()
      controller.connect(abort.signal)
      hot[`Core AutocompleteController 10x ArrowDown (${size} items, ms)`] = measureMs(() => {
        for (let i = 0; i < 10; i++) {
          input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
        }
      }, 5, 1)
      abort.abort()
      root.remove()
    }

    // Core CollectionController (Listbox) 1,000 & 10,000 items ArrowDown + typeahead
    for (const size of [1000, 10000]) {
      const root = document.createElement('div')
      root.dataset.collection = 'listbox'
      const frag = document.createDocumentFragment()
      for (let i = 0; i < size; i++) {
        const item = document.createElement('div')
        item.setAttribute('data-collection-item', '')
        item.dataset.key = `k-${i}`
        item.textContent = i === size - 1 ? 'Zebra Target' : `Row ${i}`
        frag.append(item)
      }
      root.append(frag)
      document.body.append(root)
      const ctrl = new CollectionController(root, 'listbox')
      root.addEventListener('focusin', e => ctrl.focusIn(e))
      root.addEventListener('focusout', e => ctrl.focusOut(e))
      ctrl.update({ selectionMode: 'single' })
      const first = root.firstElementChild as HTMLElement
      first.focus()

      const mutCounts = countMutations(root, () => {
        const ev = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
        Object.defineProperty(ev, 'target', { value: first })
        ctrl.keydown(ev)
      })
      const arrowMs = measureMs(() => {
        let cur = (document.activeElement as HTMLElement) || first
        for (let i = 0; i < 10; i++) {
          const ev = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
          Object.defineProperty(ev, 'target', { value: cur })
          ctrl.keydown(ev)
          cur = (document.activeElement as HTMLElement) || first
        }
      }, 3, 1)
      hot[`Core CollectionController (${size} items) 10x ArrowDown`] = {
        ms: arrowMs,
        attrMutationsPerArrowDown: mutCounts.records,
      }
      root.remove()
    }

    // Web um-autocomplete 1,000 items keystroke
    const webAc = document.createElement('um-autocomplete') as HTMLElement & { items: AutocompleteItem[] }
    webAc.items = makeAutocompleteItems(1000)
    document.body.append(webAc)
    const webAcInput = webAc.querySelector('input')!
    hot['Web um-autocomplete 5 keystrokes (1,000 items, ms)'] = measureMs(() => {
      for (const q of ['o', 'op', 'opt', 'opti', 'option 5']) {
        webAcInput.value = q
        webAcInput.dispatchEvent(new Event('input', { bubbles: true }))
      }
    }, 3, 1)
    webAc.remove()

    // Remix Autocomplete 1,000 items keystroke
    const acItems1k = makeAutocompleteItems(1000)
    const remixAcHost = document.createElement('div')
    document.body.append(remixAcHost)
    const remixAcRoot = createRoot(remixAcHost)
    remixAcRoot.render(<RemixAutocomplete items={acItems1k} defaultOpen />)
    remixAcRoot.flush()
    const remixAcInput = remixAcHost.querySelector('input')!
    hot['Remix Autocomplete 5 keystrokes (1,000 items, ms)'] = measureMs(() => {
      for (const q of ['o', 'op', 'opt', 'opti', 'option 5']) {
        remixAcInput.value = q
        remixAcInput.dispatchEvent(new Event('input', { bubbles: true }))
        remixAcRoot.flush()
      }
    }, 3, 1)
    remixAcRoot.dispose()

    results['4_collection_autocomplete_hot_paths'] = hot
  })

  it('5. Calendar month change (Core, Web, Remix)', () => {
    const cal: Record<string, unknown> = {}

    // Count Intl.DateTimeFormat constructions during 12 month changes in Core CalendarState
    const OrigDTF = Intl.DateTimeFormat
    let dtfCount = 0
    Intl.DateTimeFormat = new Proxy(OrigDTF, {
      construct(target, args, newTarget) {
        dtfCount++
        return Reflect.construct(target, args, newTarget)
      },
      apply(target, thisArg, args) {
        dtfCount++
        return Reflect.apply(target, thisArg, args)
      },
    })
    try {
      const state = new CalendarState({ defaultValue: '2026-01-15', locale: 'en-US' })
      dtfCount = 0
      const coreMs = measureMs(() => {
        for (let i = 0; i < 12; i++) {
          state.page(1)
          void state.months
        }
      }, 5, 1)
      dtfCount = 0
      state.page(1)
      void state.months
      cal['Core CalendarState (12 pages ms, DTF per page)'] = { ms12Pages: coreMs, dtfPerPage: dtfCount }
    } finally {
      Intl.DateTimeFormat = OrigDTF
    }

    // Web um-calendar 12 month changes
    const webCal = document.createElement('um-calendar')
    webCal.setAttribute('value', '2026-01-15')
    webCal.setAttribute('locale', 'en-US')
    document.body.append(webCal)
    const nextBtn = webCal.querySelector<HTMLButtonElement>('button[aria-label="Next month"]')!
    const calDayBtnBefore = webCal.querySelector<HTMLButtonElement>('.calendar-day')
    const webCalMut = countMutations(webCal, () => nextBtn.click())
    const webCalMs = measureMs(() => {
      for (let i = 0; i < 12; i++) nextBtn.click()
    }, 3, 1)
    cal['Web um-calendar (12 pages ms, mut/page)'] = {
      ms12Pages: webCalMs,
      dayBtnSurvived: webCal.querySelector('.calendar-day') === calDayBtnBefore,
      mutRecordsPerPage: webCalMut.records,
    }
    webCal.remove()

    // Remix Calendar 12 month changes
    const calHost = document.createElement('div')
    document.body.append(calHost)
    const calRoot = createRoot(calHost)
    calRoot.render(<RemixCalendar defaultValue="2026-01-15" locale="en-US" />)
    calRoot.flush()
    const remixNextBtn = calHost.querySelector<HTMLButtonElement>('button[aria-label="Next month"]')!
    const remixCalMs = measureMs(() => {
      for (let i = 0; i < 12; i++) {
        remixNextBtn.click()
        calRoot.flush()
      }
    }, 3, 1)
    cal['Remix Calendar (12 pages ms)'] = remixCalMs
    calRoot.dispose()

    results['5_calendar_month_change'] = cal
  })

  it('6. Table with 500 rows x 5 columns (Web & Remix)', () => {
    const tbl: Record<string, unknown> = {}

    // Web um-table 500 rows x 5 cols
    let webTable: HTMLElement | undefined
    tbl['Web um-table 500x5 mount (ms)'] = measureMs(() => {
      document.body.innerHTML = ''
      const t = document.createElement('um-table')
      const header = document.createElement('um-table-header')
      const hrow = document.createElement('um-table-row')
      for (let c = 0; c < 5; c++) {
        const col = document.createElement('um-table-column')
        col.textContent = `Col ${c}`
        hrow.append(col)
      }
      header.append(hrow)
      const body = document.createElement('um-table-body')
      for (let r = 0; r < 500; r++) {
        const row = document.createElement('um-table-row')
        for (let c = 0; c < 5; c++) {
          const cell = document.createElement('um-table-cell')
          cell.textContent = `R${r}C${c}`
          row.append(cell)
        }
        body.append(row)
      }
      t.append(header, body)
      document.body.append(t)
      webTable = t
    }, 3, 1)
    tbl['Web um-table 500x5 toggle striped/compact x20 (ms)'] = measureMs(() => {
      for (let i = 0; i < 20; i++) {
        webTable!.toggleAttribute('striped')
        webTable!.toggleAttribute('compact')
      }
    }, 5, 1)
    document.body.innerHTML = ''

    // Remix Table 500 rows x 5 cols
    const rowsData = Array.from({ length: 500 }, (_, r) =>
      Array.from({ length: 5 }, (_, c) => `R${r}C${c}`),
    )
    const tblHost = document.createElement('div')
    document.body.append(tblHost)
    const tblRoot = createRoot(tblHost)
    tbl['Remix Table 500x5 mount (ms)'] = measureMs(() => {
      tblRoot.render(<div />)
      tblRoot.flush()
      tblRoot.render(
        <RemixTable>
          <RemixTableHeader>
            <RemixTableRow>
              {[0, 1, 2, 3, 4].map(c => <RemixTableColumn key={c}>Col {c}</RemixTableColumn>)}
            </RemixTableRow>
          </RemixTableHeader>
          <RemixTableBody>
            {rowsData.map((cols, r) => (
              <RemixTableRow key={r}>
                {cols.map((val, c) => <RemixTableCell key={c}>{val}</RemixTableCell>)}
              </RemixTableRow>
            ))}
          </RemixTableBody>
        </RemixTable>,
      )
      tblRoot.flush()
    }, 3, 1)
    tblRoot.dispose()

    results['6_table_500_rows'] = tbl
  })

  it('7. Tabs layout read/write interleaving & Remix Tooltip MO churn', async () => {
    const misc: Record<string, unknown> = {}

    // Measure forced read-after-write transitions in um-tabs _updateCursor
    const tabs = document.createElement('um-tabs')
    tabs.innerHTML = `
      <um-tab-list>
        <um-tab tab-id="a" selected>Tab A</um-tab>
        <um-tab tab-id="b">Tab B</um-tab>
      </um-tab-list>
      <um-tab-panel tab-id="a">Panel A</um-tab-panel>
      <um-tab-panel tab-id="b">Panel B</um-tab-panel>
    `
    document.body.append(tabs)
    await Promise.resolve()
    const tabB = tabs.querySelector<HTMLElement>('.tab[data-key="b"]')!
    let lastOp: 'read' | 'write' | null = null
    let readAfterWrite = 0
    for (const prop of ['offsetLeft', 'offsetTop', 'offsetWidth', 'offsetHeight'] as const) {
      Object.defineProperty(tabB, prop, {
        configurable: true,
        get() {
          if (lastOp === 'write') readAfterWrite++
          lastOp = 'read'
          return 40
        },
      })
    }
    const cursor = tabs.querySelector<HTMLElement>('.tab-cursor')
    if (cursor) {
      const style = cursor.style
      for (const prop of ['left', 'top', 'width', 'height'] as const) {
        const desc = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, prop)
        Object.defineProperty(style, prop, {
          configurable: true,
          get() { return desc?.get?.call(this) ?? '' },
          set(v: string) { lastOp = 'write'; desc?.set?.call(this, v) },
        })
      }
    }
    tabB.click()
    misc['Web um-tabs forced read-after-write count on tab click'] = readAfterWrite
    tabs.remove()

    // Same for Remix Tabs
    const rHost = document.createElement('div')
    document.body.append(rHost)
    const rRoot = createRoot(rHost)
    rRoot.render(
      <RemixTabs defaultSelectedKey="a">
        <RemixTabList>
          <RemixTab id="a">A</RemixTab>
          <RemixTab id="b">B</RemixTab>
        </RemixTabList>
        <RemixTabPanel id="a">PA</RemixTabPanel>
        <RemixTabPanel id="b">PB</RemixTabPanel>
      </RemixTabs>,
    )
    rRoot.flush()
    const rTabB = rHost.querySelector<HTMLElement>('[role="tab"][data-key="b"]')!
    const rCursor = rHost.querySelector<HTMLElement>('.tab-cursor')!
    lastOp = null
    readAfterWrite = 0
    for (const prop of ['offsetLeft', 'offsetTop', 'offsetWidth', 'offsetHeight'] as const) {
      Object.defineProperty(rTabB, prop, {
        configurable: true,
        get() {
          if (lastOp === 'write') readAfterWrite++
          lastOp = 'read'
          return 40
        },
      })
    }
    for (const prop of ['left', 'top', 'width', 'height'] as const) {
      const desc = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, prop)
      Object.defineProperty(rCursor.style, prop, {
        configurable: true,
        get() { return desc?.get?.call(this) ?? '' },
        set(v: string) { lastOp = 'write'; desc?.set?.call(this, v) },
      })
    }
    rTabB.click()
    rRoot.flush()
    misc['Remix Tabs forced read-after-write count on tab click'] = readAfterWrite
    rRoot.dispose()

    // Remix Tooltip MO churn on content re-render
    const OrigMO = globalThis.MutationObserver
    let moCount = 0
    globalThis.MutationObserver = class extends OrigMO {
      constructor(cb: MutationCallback) { super(cb); moCount++ }
    } as typeof MutationObserver
    try {
      const tipHost = document.createElement('div')
      document.body.append(tipHost)
      const tipRoot = createRoot(tipHost)
      tipRoot.render(<RemixTooltip content="Tip 0"><button>Trigger</button></RemixTooltip>)
      tipRoot.flush()
      moCount = 0
      for (let i = 1; i <= 10; i++) {
        tipRoot.render(<RemixTooltip content={`Tip ${i}`}><button>Trigger</button></RemixTooltip>)
        tipRoot.flush()
      }
      misc['Remix Tooltip MO recreations over 10 content updates'] = moCount
      tipRoot.dispose()
    } finally {
      globalThis.MutationObserver = OrigMO
    }

    results['7_layout_and_remix_misc'] = misc
    console.log('\n=== BENCHMARK RESULTS ===\n' + JSON.stringify(results, null, 2) + '\n=========================')
  })
})
