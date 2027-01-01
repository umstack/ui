import '@umstack/core/css/editable-text'
import { ChangeDetectionStrategy, Component, computed, ElementRef, input, output, viewChild } from '@angular/core'
import type { AfterViewChecked } from '@angular/core'
import { cls, EditableTextController } from '@umstack/core'
import type { EditableTextLabels, EditableTextOptions } from '@umstack/core'
import { connectView } from './connect-view.js'
import { injectI18n } from './i18n.js'

export type { EditableTextLabels, EditableTextOptions, EditableTextRefusal, EditableTextSaveResult } from '@umstack/core'

@Component({
  selector: 'um-editable-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<span #rootEl [class]="cls('editable-text', class())"></span>`,
})
export class UmEditableText implements AfterViewChecked {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly editing = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly maxLength = input<number | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly blurBehavior = input<EditableTextOptions['blurBehavior'] | undefined>(undefined)
  readonly labels = input<Partial<EditableTextLabels> | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined)
  readonly ariaLabelledby = input<string | undefined>(undefined)
  readonly ariaDescribedby = input<string | undefined>(undefined)
  /** Stores the new text. An output cannot return a promise or a message, so this is an input. */
  readonly saveAction = input<EditableTextOptions['onSave']>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly editingChange = output<boolean>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly i18n = injectI18n()
  private readonly config = computed<EditableTextOptions>(() => ({
    value: this.value(),
    defaultValue: this.defaultValue(),
    editing: this.editing(),
    name: this.name(),
    label: this.label(),
    description: this.description(),
    errorMessage: this.errorMessage(),
    placeholder: this.placeholder(),
    maxLength: this.maxLength(),
    required: this.required(),
    disabled: this.disabled(),
    readOnly: this.readOnly(),
    blurBehavior: this.blurBehavior(),
    labels: this.labels(),
    'aria-label': this.ariaLabel(),
    'aria-labelledby': this.ariaLabelledby(),
    'aria-describedby': this.ariaDescribedby(),
    i18n: this.i18n(),
    onSave: this.saveAction(),
    onValueChange: value => this.valueChange.emit(value),
    onEditingChange: editing => this.editingChange.emit(editing),
  }))
  private readonly renderOnServer = connectView(this.rootEl, this.config, EditableTextController)

  ngAfterViewChecked(): void {
    this.renderOnServer()
  }
}
