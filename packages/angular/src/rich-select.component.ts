import '@umstack/core/css/rich-select'
import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, viewChild } from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
import { cls, RichSelectController } from '@umstack/core'
import type { RichSelectLabels, RichSelectOption, RichSelectOptions, InputVariant, Radius, Size, ValidationBehavior } from '@umstack/core'
import { connectView } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { RichSelectLabels, RichSelectOption, RichSelectOptions } from '@umstack/core'

@Component({
  selector: 'um-rich-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<div #rootEl [class]="cls('catalog-picker rich-select', class())"></div>`,
})
export class UmRichSelect implements AfterViewChecked {
  readonly options = input<readonly RichSelectOption[]>([])
  readonly selectionMode = input<'single' | 'multiple' | undefined>(undefined)
  readonly selectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly defaultSelectedKeys = input<Iterable<string> | undefined>(undefined)
  readonly searchable = input<boolean | undefined>(undefined)
  readonly clearable = input<boolean | undefined>(undefined)
  readonly maxShown = input<number | undefined>(undefined)
  readonly loading = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly fullWidth = input<boolean | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly labels = input<Partial<RichSelectLabels> | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined)
  readonly ariaLabelledby = input<string | undefined>(undefined)
  readonly ariaDescribedby = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly selectionChange = output<string[]>()
  readonly openChange = output<boolean>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly config = computed<RichSelectOptions>(() => ({
    options: this.options(),
    selectionMode: this.selectionMode(),
    selectedKeys: this.selectedKeys(),
    defaultSelectedKeys: this.defaultSelectedKeys(),
    searchable: this.searchable(),
    clearable: this.clearable(),
    maxShown: this.maxShown(),
    loading: this.loading(),
    name: this.name(),
    label: this.label(),
    placeholder: this.placeholder(),
    description: this.description(),
    errorMessage: this.errorMessage(),
    required: this.required(),
    disabled: this.disabled(),
    readOnly: this.readOnly(),
    validationBehavior: this.validationBehavior(),
    variant: this.variant(),
    size: this.size(),
    radius: this.radius(),
    fullWidth: this.fullWidth(),
    locale: this.locale(),
    labels: this.labels(),
    'aria-label': this.ariaLabel(),
    'aria-labelledby': this.ariaLabelledby(),
    'aria-describedby': this.ariaDescribedby(),
    i18n: this.i18n(),
    onSelectionChange: keys => this.selectionChange.emit(keys),
    onOpenChange: open => this.openChange.emit(open),
  }))
  private readonly renderOnServer = connectView(this.rootEl, this.config, RichSelectController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
