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
  viewChild,
} from '@angular/core'
import { CatalogPickerState, cls, connectCatalogPicker, syncCatalogPicker } from '@umstack/core'
import type { CatalogPickerConfig, CatalogPickerOptions, InputVariant, Radius, Size } from '@umstack/core'

let nextCatalogPickerId = 0

@Component({
  selector: 'um-catalog-picker-internal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('catalog-picker', prefix(), class())"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-size]="size() ?? 'md'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-full-width]="fullWidth() !== false ? 'true' : null"
      [attr.data-disabled]="options().disabled ? 'true' : null"
      [attr.data-required]="options().required ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (options().label) {
        <label [id]="id + '-label'" [for]="id + '-trigger'" class="catalog-picker-label">{{ options().label }}</label>
      }
      <div class="catalog-picker-control">
        <button
          type="button"
          [id]="id + '-trigger'"
          class="catalog-picker-trigger"
          role="combobox"
          [disabled]="!!options().disabled"
          [attr.aria-required]="options().required ? 'true' : null"
          [attr.aria-readonly]="options().readOnly ? 'true' : null"
          [attr.aria-invalid]="view().error ? 'true' : null"
          [attr.data-empty]="view().empty ? 'true' : null"
          aria-haspopup="dialog"
          [attr.aria-expanded]="view().open"
          [attr.aria-controls]="id + '-popup'"
          [attr.aria-label]="view().triggerLabel ?? null"
          [attr.aria-labelledby]="view().triggerLabelledby ?? null"
          [attr.aria-describedby]="view().describedBy ?? null"
        >
          <span class="catalog-picker-trigger-main">
            @if (view().selected?.badge) {
              <span class="catalog-picker-badge" aria-hidden="true">{{ view().selected?.badge }}</span>
            }
            <span>{{ view().displayText }}</span>
          </span>
          @if (view().selected?.trailing) {
            <span class="catalog-picker-code" [attr.dir]="view().selected?.trailingDir ?? 'ltr'">{{ view().selected?.trailing }}</span>
          }
          <svg class="catalog-picker-chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        @if (view().showClear) {
          <button type="button" class="catalog-picker-clear" [attr.aria-label]="view().labels.clear">×</button>
        }
        <input
          type="text"
          class="catalog-picker-value"
          [attr.name]="name() ?? null"
          [value]="view().value"
          [disabled]="!!options().disabled"
          [required]="view().required"
          tabindex="-1"
          aria-hidden="true"
          autocomplete="off"
        />
      </div>
      <div [id]="id + '-popup'" class="catalog-picker-popup" popover="manual" role="dialog" [attr.aria-label]="view().name" [hidden]="!view().open">
        <input
          type="text"
          class="catalog-picker-search"
          role="combobox"
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          [attr.aria-expanded]="view().entries.length > 0"
          [attr.aria-controls]="id + '-list'"
          [attr.aria-activedescendant]="view().activeId ?? null"
          [attr.aria-label]="view().labels.search"
          [attr.placeholder]="view().labels.search"
        />
        <div [id]="id + '-list'" class="catalog-picker-list" role="listbox" [attr.aria-label]="view().name" [hidden]="!view().entries.length">
          @for (entry of view().entries; track entry.value) {
            <div
              [id]="entry.id"
              class="catalog-picker-option"
              role="option"
              [attr.aria-selected]="entry.selected"
              [attr.aria-disabled]="entry.disabled ? 'true' : null"
              [attr.data-value]="entry.value"
              [attr.data-active]="entry.active ? 'true' : null"
            >
              @if (entry.badge) {
                <span class="catalog-picker-badge" aria-hidden="true">{{ entry.badge }}</span>
              }
              @if (entry.secondary) {
                <span class="catalog-picker-option-text">
                  <span class="catalog-picker-option-label">{{ entry.label }}</span>
                  <span class="catalog-picker-secondary" [attr.lang]="entry.secondaryLang ?? null" [attr.dir]="entry.secondaryLang ? 'auto' : null">{{ entry.secondary }}</span>
                </span>
              } @else {
                <span class="catalog-picker-option-label">{{ entry.label }}</span>
              }
              @if (entry.trailing) {
                <span class="catalog-picker-code" [attr.dir]="entry.trailingDir ?? 'ltr'">{{ entry.trailing }}</span>
              }
            </div>
          }
        </div>
        <p class="catalog-picker-empty" aria-hidden="true" [hidden]="view().entries.length > 0">{{ view().labels.empty }}</p>
      </div>
      @if (options().description) {
        <p [id]="id + '-description'" class="catalog-picker-description">{{ options().description }}</p>
      }
      <p [id]="id + '-error'" class="catalog-picker-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="catalog-picker-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmCatalogPickerInternal<TOptions extends CatalogPickerOptions = CatalogPickerOptions> {
  readonly config = input.required<CatalogPickerConfig<TOptions>>()
  readonly options = input.required<TOptions>()
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly fullWidth = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly openChange = output<boolean>()

  protected readonly cls = cls
  protected readonly id = `um-cpk-${++nextCatalogPickerId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly version = signal(0)
  private state: CatalogPickerState<TOptions> | undefined
  private disconnect = () => {}

  protected readonly prefix = computed(() => this.config().prefix)

  private ensureState(): CatalogPickerState<TOptions> {
    if (!this.state) this.state = new CatalogPickerState(this.id, this.config(), this.options())
    return this.state
  }

  protected readonly view = computed(() => {
    this.version()
    const current = this.ensureState()
    current.sync(this.options())
    return current.view
  })

  constructor() {
    afterNextRender(() => {
      const current = this.ensureState()
      const root = this.rootEl().nativeElement
      syncCatalogPicker(root, current)
      this.disconnect = connectCatalogPicker(root, current, {
        onValueChange: value => this.valueChange.emit(value),
        onOpenChange: open => this.openChange.emit(open),
        render: () => this.version.update(v => v + 1),
      })
    })
    afterRenderEffect(() => {
      this.view()
      if (this.state) syncCatalogPicker(this.rootEl().nativeElement, this.state)
    })
    inject(DestroyRef).onDestroy(() => this.disconnect())
  }
}
