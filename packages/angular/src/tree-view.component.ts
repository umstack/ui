import '@umstack/core/css/tree-view'
import { NgTemplateOutlet } from '@angular/common'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core'
import { cls, TreeController, TreeState } from '@umstack/core'
import type { SelectionMode, TreeItem, TreeOptions, TreeRow } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { TreeItem, TreeRow }

@Component({
  selector: 'um-tree-view',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div [class]="cls('tree-view', class())" [attr.data-disabled]="disabled() ? 'true' : null">
      <div
        #treeEl
        class="tree-view-items"
        role="tree"
        [attr.aria-label]="ariaLabel() ?? label() ?? null"
        [attr.aria-labelledby]="ariaLabelledby() ?? null"
        [attr.aria-describedby]="ariaDescribedby() ?? null"
        [attr.aria-multiselectable]="selectionMode() === 'multiple' ? 'true' : null"
        [attr.aria-disabled]="disabled() ? 'true' : null"
        [hidden]="!view().rows.length"
      >
        @for (row of view().rows; track row.key) {
          <div
            class="tree-view-item"
            [attr.role]="row.attributes['role']"
            [attr.aria-label]="row.attributes['aria-label']"
            [attr.aria-level]="row.attributes['aria-level']"
            [attr.aria-posinset]="row.attributes['aria-posinset']"
            [attr.aria-setsize]="row.attributes['aria-setsize']"
            [attr.aria-expanded]="row.attributes['aria-expanded']"
            [attr.aria-selected]="row.attributes['aria-selected']"
            [attr.aria-disabled]="row.attributes['aria-disabled']"
            [attr.aria-busy]="row.attributes['aria-busy']"
            [attr.aria-hidden]="row.attributes['aria-hidden']"
            [attr.data-kind]="row.kind"
            [attr.data-tree-key]="row.key"
            [attr.data-selected]="row.attributes['data-selected']"
            [attr.data-disabled]="row.attributes['data-disabled']"
            [attr.tabindex]="row.kind === 'loading' ? null : row.tabIndex"
            [style.--tree-view-level]="row.level"
          >
            <span
              class="tree-view-toggle"
              [attr.role]="row.toggleAttributes['role']"
              [attr.aria-label]="row.toggleAttributes['aria-label']"
              [attr.aria-expanded]="row.toggleAttributes['aria-expanded']"
              [attr.aria-hidden]="row.toggleAttributes['aria-hidden']"
              [attr.data-tree-toggle]="row.toggleAttributes['data-tree-toggle']"
            ></span>
            <span class="tree-view-content">
              @if (row.kind === 'item' && itemTemplate(); as template) {
                <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ $implicit: row.item, row }" />
              } @else {
                {{ row.text }}
                @if (row.kind === 'item' && row.item.description) {
                  <span class="tree-view-description">{{ row.item.description }}</span>
                }
              }
            </span>
          </div>
        }
      </div>
      <div class="tree-view-empty" [hidden]="view().rows.length > 0">{{ view().emptyText }}</div>
      <span class="tree-view-announcement" role="status">{{ view().announcement }}</span>
    </div>
  `,
})
export class UmTreeView {
  readonly items = input<readonly TreeItem[]>([])
  readonly expandedKeys = input<Iterable<string> | undefined>(undefined)
  readonly defaultExpandedKeys = input<Iterable<string> | undefined>(undefined)
  readonly selectionMode = input<SelectionMode | 'none' | undefined>(undefined)
  readonly selectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly defaultSelectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly disabledKeys = input<Iterable<string> | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly disallowEmptySelection = input<boolean | undefined>(undefined)
  readonly loadChildren = input<TreeOptions['loadChildren']>(undefined)
  readonly loadingContent = input<string | undefined>(undefined)
  readonly loadedContent = input<string | undefined>(undefined)
  readonly errorContent = input<string | undefined>(undefined)
  readonly emptyContent = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly class = input<string | undefined>(undefined)

  readonly expandedKeysChange = output<string[]>()
  readonly selectedKeysChange = output<string[]>()
  readonly action = output<string>()

  /** `<ng-template #item let-item let-row="row">` replaces the label and description. Keep it free of controls. */
  protected readonly itemTemplate = contentChild<TemplateRef<{ $implicit: TreeItem; row: TreeRow }>>('item')
  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly treeEl = viewChild.required<ElementRef<HTMLElement>>('treeEl')
  private readonly version = signal(0)
  private readonly state = new TreeState()
  private controller: TreeController | undefined
  private initialized = false

  // Indexing reads every item, so it follows the inputs and not each key press.
  private readonly synced = computed(() => {
    if (!this.initialized) {
      this.initialized = true
      this.state.setExpandedKeys(this.defaultExpandedKeys() ?? [])
      this.state.setSelectedKeys(this.defaultSelectedKeys() ?? [])
    }
    this.state.sync({
      items: this.items(),
      expandedKeys: this.expandedKeys(),
      selectionMode: this.selectionMode(),
      selectedKeys: this.selectedKeys(),
      disabledKeys: this.disabledKeys(),
      disabled: this.disabled(),
      disallowEmptySelection: this.disallowEmptySelection(),
      loadChildren: this.loadChildren(),
      loadingContent: this.loadingContent(),
      loadedContent: this.loadedContent(),
      errorContent: this.errorContent(),
      emptyContent: this.emptyContent(),
      i18n: this.i18n(),
      onExpandedChange: keys => this.expandedKeysChange.emit(keys),
      onSelectionChange: keys => this.selectedKeysChange.emit(keys),
      onAction: key => this.action.emit(key),
    })
    return {}
  })
  protected readonly view = computed(() => {
    this.synced()
    this.version()
    return { rows: this.state.rows, announcement: this.state.announcement, emptyText: this.state.emptyText }
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const abort = new AbortController()
      this.controller = new TreeController(this.state, this.treeEl().nativeElement, () => this.version.update(value => value + 1))
      this.controller.connect(abort.signal)
      this.controller.paint()
      destroyRef.onDestroy(() => abort.abort())
    })
    afterRenderEffect(() => {
      this.view()
      untracked(() => this.controller?.paint())
    })
  }

  focus(options?: FocusOptions): void {
    this.controller?.focus(undefined, options)
  }
}
