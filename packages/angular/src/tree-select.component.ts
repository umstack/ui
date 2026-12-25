import '@umstack/core/css/tree-view'
import '@umstack/core/css/tree-select'
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import { cls, TreeSelectController, TreeSelectState } from '@umstack/core'
import type {
  InputVariant,
  Radius,
  SelectionMode,
  Size,
  TreeItem,
  TreeSelectLabels,
  TreeSelectOptions,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { TreeSelectLabels }

let nextTreeSelectId = 0

@Component({
  selector: 'um-tree-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('tree-select', class())"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-size]="size() ?? 'md'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-full-width]="fullWidth() !== false ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [id]="id + '-label'" [for]="id + '-trigger'" class="tree-select-label">{{ label() }}</label>
      }
      <div class="tree-select-field">
        <button
          type="button"
          [id]="id + '-trigger'"
          class="tree-select-trigger"
          role="combobox"
          aria-haspopup="dialog"
          [attr.aria-expanded]="view().open"
          [attr.aria-controls]="id + '-popover'"
          [attr.aria-label]="view().ariaLabel ?? null"
          [attr.aria-labelledby]="view().ariaLabelledby ?? null"
          [attr.aria-describedby]="view().describedBy ?? null"
          [attr.aria-required]="required() ? 'true' : null"
          [attr.aria-readonly]="readOnly() ? 'true' : null"
          [attr.aria-invalid]="view().error ? 'true' : null"
          [disabled]="disabled() ?? false"
          [attr.popovertarget]="view().locked ? null : id + '-popover'"
        >
          <span class="tree-select-value" [attr.data-empty]="view().empty ? 'true' : null">{{ view().text }}</span>
        </button>
        @if (view().showClear) {
          <button type="button" class="tree-select-clear" [attr.aria-label]="view().labels.clear">×</button>
        }
        <select
          class="tree-select-native"
          [attr.name]="name() ?? null"
          [disabled]="disabled() ?? false"
          [required]="view().required"
          tabindex="-1"
          aria-hidden="true"
        ></select>
      </div>
      <div
        [id]="id + '-popover'"
        class="tree-select-popover"
        popover="auto"
        role="dialog"
        [attr.dir]="i18n().hasProvider ? i18n().direction : null"
        tabindex="-1"
        [attr.aria-label]="view().ariaLabel ?? null"
        [attr.aria-labelledby]="view().ariaLabelledby ?? null"
      >
        @if (searchable()) {
          <input
            type="search"
            class="tree-select-search"
            autocomplete="off"
            enterkeyhint="search"
            [attr.aria-label]="view().labels.search"
            [attr.placeholder]="view().labels.search"
          />
        }
        <div class="tree-view">
          <div
            class="tree-view-items"
            role="tree"
            [attr.aria-label]="view().ariaLabel ?? null"
            [attr.aria-labelledby]="view().ariaLabelledby ?? null"
            [attr.aria-multiselectable]="view().multiple ? 'true' : null"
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
                [attr.aria-checked]="row.attributes['aria-checked']"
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
                  {{ row.text }}
                  @if (row.kind === 'item' && row.item.description) {
                    <span class="tree-view-description">{{ row.item.description }}</span>
                  }
                </span>
              </div>
            }
          </div>
          <div class="tree-view-empty" [hidden]="!view().open || view().rows.length > 0">{{ view().emptyText }}</div>
          <span class="tree-view-announcement" role="status">{{ view().announcement }}</span>
          <span class="tree-view-announcement" role="status">{{ view().searchStatus }}</span>
        </div>
      </div>
      @if (description()) {
        <p [id]="id + '-description'" class="tree-select-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="tree-select-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
    </div>
  `,
})
export class UmTreeSelect {
  readonly items = input<readonly TreeItem[]>([])
  readonly selectionMode = input<SelectionMode | undefined>(undefined)
  readonly independentSelection = input<boolean | undefined>(undefined)
  readonly selectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly defaultSelectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly valueLabels = input<Readonly<Record<string, string>> | undefined>(undefined)
  readonly defaultExpandedKeys = input<Iterable<string> | undefined>(undefined)
  readonly disabledKeys = input<Iterable<string> | undefined>(undefined)
  readonly loadChildren = input<TreeSelectOptions['loadChildren']>(undefined)
  readonly searchable = input<boolean | undefined>(undefined)
  readonly clearable = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<TreeSelectLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  /** The form receives one entry per selected key. */
  readonly name = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly placeholder = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly fullWidth = input<boolean | undefined>(true)
  readonly class = input<string | undefined>(undefined)

  /** With several choices, a fully ticked parent is reported instead of its children. */
  readonly selectedKeysChange = output<string[]>()

  protected readonly cls = cls
  protected readonly id = `um-tree-select-${++nextTreeSelectId}`
  protected readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: TreeSelectState | undefined
  private controller: TreeSelectController | undefined

  // Indexing reads every item, so it follows the inputs and not each key press.
  private readonly synced = computed(() => {
    const options: TreeSelectOptions = {
      items: this.items(),
      selectionMode: this.selectionMode(),
      independentSelection: this.independentSelection(),
      selectedKeys: this.selectedKeys(),
      defaultSelectedKeys: this.defaultSelectedKeys(),
      valueLabels: this.valueLabels(),
      defaultExpandedKeys: this.defaultExpandedKeys(),
      disabledKeys: this.disabledKeys(),
      loadChildren: this.loadChildren(),
      searchable: this.searchable(),
      clearable: this.clearable(),
      labels: this.labels(),
      required: this.required(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledby(),
      ariaDescribedby: this.ariaDescribedby(),
      placeholder: this.placeholder(),
      description: this.description(),
      errorMessage: this.errorMessage(),
      validationBehavior: this.validationBehavior(),
      i18n: this.i18n(),
    }
    // Inputs are not readable in the constructor, so the state starts with the first render.
    this.state ??= new TreeSelectState(this.id, options)
    this.state.sync(options)
    return { state: this.state }
  })
  protected readonly view = computed(() => {
    this.version()
    return this.synced().state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const abort = new AbortController()
      this.controller = new TreeSelectController(this.rootEl().nativeElement, this.state!, {
        onSelectionChange: keys => this.selectedKeysChange.emit(keys),
        render: () => this.version.update(version => version + 1),
      })
      this.controller.connect(abort.signal)
      this.controller.paint()
      destroyRef.onDestroy(() => abort.abort())
    })
    afterRenderEffect(() => {
      this.view()
      untracked(() => this.controller?.paint())
    })
  }
}
