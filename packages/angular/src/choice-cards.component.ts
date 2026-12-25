import '@umstack/core/css/choice-cards'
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
import { ChoiceCardsState, cls, connectChoiceCards, syncChoiceCards } from '@umstack/core'
import type {
  ChoiceCardOption,
  ChoiceCardsLabels,
  ChoiceCardsMode,
  ChoiceCardsOptions,
  ValidationBehavior,
} from '@umstack/core'

export type { ChoiceCardOption, ChoiceCardsLabels, ChoiceCardsMode }

let nextChoiceCardsId = 0

@Component({
  selector: 'um-choice-cards',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <fieldset
      #rootEl
      [class]="cls('choice-cards', class())"
      [attr.aria-label]="view().groupLabel ?? null"
      [attr.aria-labelledby]="view().groupLabelledby ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <legend [id]="id + '-label'" class="choice-cards-label">{{ label() }}</legend>
      }
      @if (description()) {
        <p [id]="id + '-description'" class="choice-cards-description">{{ description() }}</p>
      }
      <div class="choice-cards-grid">
        @for (item of view().items; track item.value) {
          <label
            [for]="item.id"
            class="choice-card"
            [attr.data-checked]="item.checked ? 'true' : null"
            [attr.data-disabled]="item.disabled ? 'true' : null"
          >
            @if (item.imageSrc) {
              <img class="choice-card-media" [src]="item.imageSrc" [alt]="item.imageAlt" />
            }
            <div class="choice-card-body">
              <div class="choice-card-top">
                <div class="choice-card-heading">
                  <span class="choice-card-title">{{ item.title }}</span>
                  @if (item.badge) {
                    <span class="choice-card-badge">{{ item.badge }}</span>
                  }
                </div>
                <input
                  [id]="item.id"
                  [attr.type]="item.inputType"
                  [attr.name]="item.inputName"
                  [value]="item.value"
                  class="choice-card-input"
                  [checked]="item.checked"
                  [disabled]="item.disabled"
                  [required]="view().behavior === 'native' && view().mode === 'single' && !!required() && !item.disabled"
                />
              </div>
              @if (item.description) {
                <span class="choice-card-description">{{ item.description }}</span>
              }
            </div>
          </label>
        }
      </div>
      <p [id]="id + '-error'" class="choice-cards-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="choice-cards-status" role="status">{{ view().status }}</p>
    </fieldset>
  `,
})
export class UmChoiceCards {
  readonly options = input<readonly ChoiceCardOption[]>([])
  readonly selectionMode = input<ChoiceCardsMode | undefined>(undefined)
  readonly value = input<readonly string[] | undefined>(undefined)
  readonly defaultValue = input<readonly string[] | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly columns = input<number | undefined>(undefined)
  readonly labels = input<Partial<ChoiceCardsLabels> | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string[]>()

  protected readonly cls = cls
  protected readonly id = `um-choice-cards-${++nextChoiceCardsId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: ChoiceCardsState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: ChoiceCardsOptions = {
      options: this.options(),
      selectionMode: this.selectionMode(),
      value: this.value(),
      defaultValue: this.defaultValue(),
      name: this.name(),
      columns: this.columns(),
      labels: this.labels(),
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
    this.state ??= new ChoiceCardsState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncChoiceCards(this.rootEl().nativeElement, this.view()))
    afterNextRender(() => {
      destroyRef.onDestroy(connectChoiceCards(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
