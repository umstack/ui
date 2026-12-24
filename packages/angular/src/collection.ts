import { CollectionController } from '@umstack/core'
import type { CollectionOptions, Orientation, SelectionMode } from '@umstack/core'
import {
  afterRenderEffect,
  DestroyRef,
  inject,
  Injectable,
  InjectionToken,
  untracked,
  type ElementRef,
  type Signal,
} from '@angular/core'

@Injectable({ providedIn: 'root' })
export class CollectionItemIdGenerator {
  private count = 0
  next(): string {
    return `um-item-${++this.count}`
  }
}

export interface CollectionContext {
  fromKey: boolean
  suppressClick: boolean
  isDisabled: (key: string) => boolean
}

export const COLLECTION_CONTEXT = new InjectionToken<CollectionContext>('UM_COLLECTION_CONTEXT')

/** Runs the item's own click handlers for a keyboard activation, without activating the collection again. */
export function clickItemFromKeyboard(context: CollectionContext | null, event: Event): void {
  if (!context?.fromKey) return
  context.suppressClick = true
  try {
    (event.currentTarget as HTMLElement).click()
  } finally {
    context.suppressClick = false
  }
}

// Items never sync the collection themselves: one observer batch covers any number of changed items.
const MUTATION_OPTIONS: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ['data-key', 'data-item-disabled', 'data-selected-prop', 'data-text-value'],
}

export interface BindCollectionOptions {
  kind: 'listbox' | 'menu'
  rootEl: Signal<ElementRef<HTMLElement> | undefined>
  selectionMode: Signal<SelectionMode | 'none' | undefined>
  selectedKeys: Signal<Iterable<string> | undefined>
  defaultSelectedKeys: Signal<Iterable<string> | undefined>
  disabledKeys: Signal<Iterable<string> | undefined>
  disabled: Signal<boolean>
  disallowEmptySelection: Signal<boolean>
  orientation: Signal<Orientation | undefined>
  loop: Signal<boolean | undefined>
  closeOnSelect?: Signal<boolean | undefined>
  onSelectionChange: (keys: string[]) => void
  onAction: (key: string) => void
  onClose?: (reason: 'select' | 'escape' | 'tab') => void
}

export interface CollectionBinding {
  readonly context: CollectionContext
  onClick: (event: MouseEvent) => void
  onKeydown: (event: KeyboardEvent) => void
  onFocusIn: (event: FocusEvent) => void
  onFocusOut: (event: FocusEvent) => void
  focus: (key?: string, options?: FocusOptions) => void
}

export function bindCollection(options: BindCollectionOptions): CollectionBinding {
  const destroyRef = inject(DestroyRef)
  let controller: CollectionController | null = null
  let observer: MutationObserver | null = null

  const readOptions = (): CollectionOptions => {
    const selectedKeys = options.selectedKeys()
    const defaultSelectedKeys = options.defaultSelectedKeys()
    const disabledKeys = options.disabledKeys()
    return {
      selectionMode: options.selectionMode(),
      selectedKeys: selectedKeys === undefined ? undefined : [...selectedKeys],
      defaultSelectedKeys: defaultSelectedKeys === undefined ? undefined : [...defaultSelectedKeys],
      disabledKeys: disabledKeys === undefined ? undefined : [...disabledKeys],
      disabled: options.disabled(),
      disallowEmptySelection: options.disallowEmptySelection(),
      orientation: options.orientation(),
      loop: options.loop(),
      closeOnSelect: options.closeOnSelect?.(),
      onSelectionChange: (keys) => options.onSelectionChange(keys),
      onAction: (key) => options.onAction(key),
      onClose: options.onClose ? (reason) => options.onClose?.(reason) : undefined,
    }
  }

  const sync = () => {
    if (!controller) return
    controller.update(untracked(readOptions))
  }

  const context: CollectionContext = {
    fromKey: false,
    suppressClick: false,
    isDisabled: (key) => Boolean(controller?.state.isDisabled(key)),
  }

  afterRenderEffect(() => {
    const snapshot = readOptions()
    const root = options.rootEl()?.nativeElement
    if (!root) return
    if (!controller) {
      controller = new CollectionController(root, options.kind)
      observer = new MutationObserver(sync)
      observer.observe(root, MUTATION_OPTIONS)
      destroyRef.onDestroy(() => {
        observer?.disconnect()
        observer = null
        controller = null
      })
    }
    controller.update(snapshot)
  })

  return {
    context,
    onClick: (event) => {
      if (context.suppressClick) return
      controller?.click(event)
    },
    onKeydown: (event) => {
      context.fromKey = true
      try {
        controller?.keydown(event)
      } finally {
        context.fromKey = false
      }
    },
    onFocusIn: (event) => {
      controller?.focusIn(event)
    },
    onFocusOut: (event) => {
      controller?.focusOut(event)
    },
    focus: (key, focusOptions) => {
      controller?.focus(key, focusOptions)
    },
  }
}
