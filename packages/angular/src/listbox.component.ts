import { clickOnActivationKey } from '@umstack/core'
import type { Orientation, SelectionMode } from '@umstack/core'
import '@umstack/core/css/listbox'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core'
import {
  bindCollection,
  COLLECTION_CONTEXT,
  CollectionItemIdGenerator,
} from './collection.js'

@Component({
  selector: 'um-listbox',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  providers: [
    {
      provide: COLLECTION_CONTEXT,
      useFactory: () => inject(UmListbox).collection.context,
    },
  ],
  template: `
    <div
      #rootEl
      [attr.aria-label]="ariaLabel() ?? label() ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-describedby]="ariaDescribedby() ?? null"
      class="listbox"
      role="listbox"
      data-collection="listbox"
      (click)="collection.onClick($event)"
      (keydown)="collection.onKeydown($event)"
      (focusin)="collection.onFocusIn($event)"
      (focusout)="collection.onFocusOut($event)"
    >
      <ng-content />
    </div>
  `,
})
export class UmListbox {
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly selectionMode = input<SelectionMode | 'none' | undefined>(undefined)
  readonly selectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly defaultSelectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly disabledKeys = input<Iterable<string> | undefined>(undefined)
  readonly disabled = input(false)
  readonly disallowEmptySelection = input(false)
  readonly orientation = input<Orientation | undefined>(undefined)
  readonly loop = input<boolean | undefined>(undefined)

  readonly selectedKeysChange = output<string[]>()
  readonly action = output<string>()

  private readonly rootEl = viewChild<ElementRef<HTMLDivElement>>('rootEl')

  readonly collection = bindCollection({
    kind: 'listbox',
    rootEl: this.rootEl,
    selectionMode: this.selectionMode,
    selectedKeys: this.selectedKeys,
    defaultSelectedKeys: this.defaultSelectedKeys,
    disabledKeys: this.disabledKeys,
    disabled: this.disabled,
    disallowEmptySelection: this.disallowEmptySelection,
    orientation: this.orientation,
    loop: this.loop,
    onSelectionChange: (keys) => this.selectedKeysChange.emit(keys),
    onAction: (key) => this.action.emit(key),
  })

  focus(key?: string, options?: FocusOptions): void {
    this.collection.focus(key, options)
  }
}

@Component({
  selector: 'um-listbox-item',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #itemEl
      class="listbox-item"
      role="option"
      data-collection-item=""
      [attr.data-key]="itemKey()"
      [attr.data-text-value]="textValue() ?? null"
      [attr.data-item-disabled]="disabled() ? '' : null"
      [attr.data-selected-prop]="selected() ? 'true' : 'false'"
      [attr.aria-selected]="inCollection ? null : (selected() ? 'true' : 'false')"
      [attr.aria-disabled]="inCollection ? null : (disabled() ? 'true' : null)"
      [attr.data-selected]="inCollection ? null : (selected() ? 'true' : null)"
      [attr.data-active]="active() ? 'true' : null"
      [attr.data-disabled]="inCollection ? null : (disabled() ? 'true' : null)"
      [attr.tabindex]="inCollection ? null : (disabled() ? -1 : 0)"
      (click)="onClick($event)"
      (keydown)="onKeydown($event)"
    >
      <ng-content />
    </div>
  `,
})
export class UmListboxItem {
  readonly value = input<string | undefined>(undefined)
  readonly textValue = input<string | undefined>(undefined)
  readonly selected = input(false)
  readonly active = input(false)
  readonly disabled = input(false)

  readonly action = output<string>()

  private readonly itemEl = viewChild<ElementRef<HTMLDivElement>>('itemEl')
  private readonly collection = inject(COLLECTION_CONTEXT, { optional: true })
  private readonly fallbackKey = inject(CollectionItemIdGenerator).next()
  protected readonly inCollection = this.collection !== null
  protected readonly itemKey = computed(() => this.value() ?? this.fallbackKey)

  constructor() {
    if (!this.collection) return
    const ctx = this.collection
    const destroyRef = inject(DestroyRef)
    let boundNode: HTMLDivElement | null = null

    afterRenderEffect(() => {
      this.itemKey()
      this.disabled()
      this.selected()
      this.textValue()

      const node = this.itemEl()?.nativeElement
      if (node && node !== boundNode) {
        boundNode = node
        const handleCollectionAction = (event: Event) => {
          const key = (event as CustomEvent<{ key: string }>).detail.key
          this.action.emit(key)
          if (ctx.fromKey) {
            ctx.suppressClick = true
            try {
              node.click()
            } finally {
              ctx.suppressClick = false
            }
          }
        }
        node.addEventListener('collectionaction', handleCollectionAction)
        destroyRef.onDestroy(() => {
          node.removeEventListener('collectionaction', handleCollectionAction)
          ctx.sync()
        })
      }
      untracked(() => ctx.sync())
    })
  }

  protected onClick(event: MouseEvent): void {
    if (this.disabled() || this.collection?.isDisabled(this.itemKey())) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.inCollection && !this.disabled()) clickOnActivationKey(event)
  }
}

@Component({
  selector: 'um-listbox-section',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div class="listbox-section" role="group" [attr.aria-label]="ariaLabel() ?? title() ?? null">
      @if (title()) {
        <div class="listbox-section-title">{{ title() }}</div>
      }
      <ng-content />
    </div>
  `,
})
export class UmListboxSection {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly title = input<string | undefined>(undefined)
}
