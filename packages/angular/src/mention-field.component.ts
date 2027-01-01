import '@umstack/core/css/mention-field'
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
import { cls, connectMentionField, MentionFieldState, syncMentionField } from '@umstack/core'
import type {
  InputVariant,
  MentionFieldLabels,
  MentionFieldOptions,
  MentionItem,
  MentionMatch,
  Radius,
  Size,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { MentionFieldLabels, MentionItem, MentionMatch } from '@umstack/core'

let nextMentionFieldId = 0

@Component({
  selector: 'um-mention-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('mention-field', class())"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-size]="size() ?? 'md'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-full-width]="fullWidth() !== false ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [id]="id + '-label'" [for]="id + '-input'" class="mention-field-label">{{ label() }}</label>
      }
      <div class="mention-field-control">
        <textarea
          [id]="id + '-input'"
          class="mention-field-input"
          [attr.name]="name() ?? null"
          [rows]="view().rows"
          [value]="view().value"
          [attr.placeholder]="placeholder() ?? null"
          [disabled]="!!disabled()"
          [readOnly]="!!readOnly()"
          [required]="view().behavior === 'native' && !!required()"
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          [attr.aria-expanded]="view().expanded"
          [attr.aria-controls]="id + '-list'"
          [attr.aria-activedescendant]="view().activeId ?? null"
          [attr.aria-label]="view().inputLabel ?? null"
          [attr.aria-labelledby]="view().inputLabelledby ?? null"
          [attr.aria-describedby]="view().describedBy ?? null"
          [attr.aria-invalid]="view().error ? 'true' : null"
          [attr.aria-required]="view().behavior === 'aria' && required() ? 'true' : null"
        ></textarea>
      </div>
      <div [id]="id + '-popup'" class="mention-field-popup" popover="manual" [hidden]="!view().open">
        <div [id]="id + '-list'" class="mention-field-list" role="listbox" [attr.aria-label]="view().labels.suggestions" [hidden]="!view().expanded">
          @for (entry of view().entries; track entry.value) {
            <div
              [id]="entry.id"
              class="mention-field-option"
              role="option"
              [attr.aria-selected]="entry.active"
              [attr.aria-disabled]="entry.disabled ? 'true' : null"
              [attr.data-value]="entry.value"
              [attr.data-active]="entry.active ? 'true' : null"
            >
              <span class="mention-field-option-main">
                <span class="mention-field-option-label">{{ entry.label }}</span>
                @if (entry.description) {
                  <span class="mention-field-option-description">{{ entry.description }}</span>
                }
              </span>
              <span class="mention-field-option-handle" dir="ltr">{{ entry.handleText }}</span>
            </div>
          }
        </div>
        <p class="mention-field-empty" [hidden]="!view().message">{{ view().message }}</p>
      </div>
      <input type="hidden" class="mention-field-mentions" [attr.name]="mentionsName() ?? null" [value]="view().mentionsJson" [disabled]="!!disabled()" />
      @if (description()) {
        <p [id]="id + '-description'" class="mention-field-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="mention-field-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="mention-field-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmMentionField {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly items = input<readonly MentionItem[] | undefined>(undefined)
  readonly loadItems = input<MentionFieldOptions['loadItems']>(undefined)
  readonly trigger = input<string | undefined>(undefined)
  readonly triggers = input<readonly string[] | undefined>(undefined)
  readonly maxSuggestions = input<number | undefined>(undefined)
  readonly allowSpaces = input<boolean | undefined>(undefined)
  readonly rows = input<number | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly labels = input<Partial<MentionFieldLabels> | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined)
  readonly ariaLabelledby = input<string | undefined>(undefined)
  readonly ariaDescribedby = input<string | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly fullWidth = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly mentionsName = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly mentionsChange = output<MentionMatch[]>()
  readonly mentionSelect = output<MentionItem>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-mf-${++nextMentionFieldId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly version = signal(0)
  private state: MentionFieldState | undefined
  private disconnect = () => {}

  private options(): MentionFieldOptions {
    return {
      value: this.value(),
      defaultValue: this.defaultValue(),
      items: this.items(),
      loadItems: this.loadItems(),
      trigger: this.trigger(),
      triggers: this.triggers(),
      maxSuggestions: this.maxSuggestions(),
      allowSpaces: this.allowSpaces(),
      rows: this.rows(),
      locale: this.locale(),
      placeholder: this.placeholder(),
      required: this.required(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      description: this.description(),
      errorMessage: this.errorMessage(),
      validationBehavior: this.validationBehavior(),
      labels: this.labels(),
      i18n: this.i18n(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledby(),
      ariaDescribedby: this.ariaDescribedby(),
    }
  }

  private ensureState(): MentionFieldState {
    if (!this.state) this.state = new MentionFieldState(this.id, this.options())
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
      syncMentionField(root, current)
      this.disconnect = connectMentionField(root, current, {
        onValueChange: (value, mentions) => {
          this.valueChange.emit(value)
          this.mentionsChange.emit(mentions)
        },
        onSelect: item => this.mentionSelect.emit(item),
        render: () => this.version.update(v => v + 1),
      })
    })
    afterRenderEffect(() => {
      this.view()
      if (this.state) syncMentionField(this.rootEl().nativeElement, this.state)
    })
    inject(DestroyRef).onDestroy(() => this.disconnect())
  }
}
