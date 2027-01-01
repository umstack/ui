import '@umstack/core/css/tag-input'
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
import { cls, connectTagInput, syncTagInput, TagInputState, xIcon } from '@umstack/core'
import type {
  InputVariant,
  Radius,
  SemanticColor,
  Size,
  TagInputLabels,
  TagInputOptions,
  TagInputRejection,
  TagInputType,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { TagInputLabels, TagInputRejection, TagInputType }

let nextTagInputId = 0

@Component({
  selector: 'um-tag-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('tag-input', class())"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-color]="color() ?? 'default'"
      [attr.data-size]="size() ?? 'md'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [for]="id + '-input'" class="tag-input-label">{{ label() }}</label>
      }
      <div class="tag-input-box">
        <ul class="tag-input-list" [attr.aria-label]="view().listLabel">
          @for (tag of view().tags; track tag.index + '-' + tag.value) {
            <li class="tag-input-tag">
              <span class="tag-input-tag-text">{{ tag.value }}</span>
              @if (!readOnly()) {
                <button
                  type="button"
                  class="tag-input-remove"
                  [attr.data-tag-index]="tag.index"
                  [attr.aria-label]="tag.removeLabel"
                  [disabled]="disabled() ?? false"
                >
                  <svg class="tag-input-remove-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path [attr.d]="xIcon" />
                  </svg>
                </button>
              }
            </li>
          }
        </ul>
        <input
          type="text"
          [id]="id + '-input'"
          class="tag-input-input"
          autocomplete="off"
          [value]="view().draft"
          [attr.placeholder]="placeholder() ?? null"
          [disabled]="disabled() ?? false"
          [readOnly]="readOnly() ?? false"
          [required]="view().behavior === 'native' && !!required() && view().values.length === 0"
          [attr.aria-required]="view().behavior === 'aria' && required() ? 'true' : null"
          [attr.aria-label]="view().inputLabel ?? null"
          [attr.aria-labelledby]="ariaLabelledby() ?? null"
          [attr.aria-describedby]="view().describedBy ?? null"
          [attr.aria-invalid]="view().error ? 'true' : null"
        />
      </div>
      <div class="tag-input-helper">
        @if (description()) {
          <p [id]="id + '-description'" class="tag-input-description">{{ description() }}</p>
        }
        <p [id]="id + '-error'" class="tag-input-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      <p class="tag-input-status" role="status">{{ view().status }}</p>
      <span class="tag-input-values" hidden></span>
    </div>
  `,
})
export class UmTagInput {
  readonly value = input<readonly string[] | undefined>(undefined)
  readonly defaultValue = input<readonly string[] | undefined>(undefined)
  readonly type = input<TagInputType | undefined>(undefined)
  readonly validate = input<TagInputOptions['validate']>(undefined)
  readonly normalize = input<TagInputOptions['normalize']>(undefined)
  readonly separators = input<readonly string[] | undefined>(undefined)
  readonly caseSensitive = input<boolean | undefined>(undefined)
  readonly maxTags = input<number | undefined>(undefined)
  readonly addOnBlur = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<TagInputLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string[]>()
  readonly reject = output<TagInputRejection[]>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly xIcon = xIcon
  protected readonly id = `um-tag-input-${++nextTagInputId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: TagInputState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: TagInputOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      type: this.type(),
      validate: this.validate(),
      normalize: this.normalize(),
      separators: this.separators(),
      caseSensitive: this.caseSensitive(),
      maxTags: this.maxTags(),
      addOnBlur: this.addOnBlur(),
      labels: this.labels(),
      i18n: this.i18n(),
      required: this.required(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledby(),
      ariaDescribedby: this.ariaDescribedby(),
      description: this.description(),
      errorMessage: this.errorMessage(),
      validationBehavior: this.validationBehavior(),
    }
    this.state ??= new TagInputState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncTagInput(this.rootEl().nativeElement, this.view(), this.name(), !!this.disabled()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectTagInput(this.rootEl().nativeElement, this.state!, {
        name: () => this.name(),
        disabled: () => !!this.disabled(),
        onValueChange: value => this.valueChange.emit(value),
        onReject: rejected => this.reject.emit(rejected),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
