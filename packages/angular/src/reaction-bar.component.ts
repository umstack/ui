import '@umstack/core/css/reaction-bar'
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
import {
  ReactionBarController,
  ReactionBarState,
  cls,
  type ReactionBarLabels,
  type ReactionBarOptions,
  type ReactionItem,
  type ReactionOption,
  type Size,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { ReactionBarLabels, ReactionBarOptions, ReactionItem, ReactionOption }

let nextReactionBarId = 0

@Component({
  selector: 'um-reaction-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('reaction-bar', class())"
      role="group"
      [attr.aria-label]="view().groupLabel"
      [attr.data-size]="view().size"
      [attr.data-disabled]="view().disabled ? '' : null"
    >
      @for (chip of view().chips; track chip.id) {
        <span class="reaction-chip-wrapper">
          <button
            type="button"
            class="reaction-chip"
            [attr.data-reaction-id]="chip.id"
            [attr.aria-pressed]="chip.pressed"
            [attr.aria-label]="chip.label"
            [attr.aria-describedby]="chip.people ? chip.tooltipId : null"
            [disabled]="chip.disabled"
          >
            <span class="reaction-chip-emoji" aria-hidden="true">{{ chip.emoji }}</span>
            <span class="reaction-chip-count" aria-hidden="true">{{ chip.count }}</span>
          </button>
          @if (chip.people) {
            <span [id]="chip.tooltipId" role="tooltip" class="reaction-chip-tooltip">{{ chip.people }}</span>
          }
        </span>
      }
      @if (view().canAdd) {
        <span class="reaction-bar-add-wrapper">
          <button
            type="button"
            class="reaction-bar-add"
            [attr.aria-label]="view().addLabel"
            [attr.aria-expanded]="view().pickerOpen"
            [attr.aria-controls]="view().pickerId"
            [disabled]="view().disabled"
          >
            <span aria-hidden="true">+</span>
          </button>
          <span
            [id]="view().pickerId"
            role="group"
            class="reaction-bar-picker"
            [attr.aria-label]="view().pickerLabel"
            [hidden]="!view().pickerOpen"
          >
            @for (option of view().options; track option.id) {
              <button
                type="button"
                class="reaction-picker-option"
                [attr.data-reaction-id]="option.id"
                [attr.aria-label]="option.label"
                [attr.aria-pressed]="option.pressed"
                [attr.title]="option.label"
                [disabled]="option.disabled"
              >{{ option.emoji }}</button>
            }
          </span>
        </span>
      }
    </div>
  `,
})
export class UmReactionBar {
  readonly reactions = input<readonly ReactionItem[] | undefined>(undefined)
  readonly defaultReactions = input<readonly ReactionItem[] | undefined>(undefined)
  readonly availableReactions = input<readonly ReactionOption[] | undefined>(undefined)
  readonly allowAdd = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(false)
  readonly size = input<Size | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly labels = input<Partial<ReactionBarLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly toggle = output<{ item: ReactionItem; reactions: ReactionItem[] }>()
  readonly add = output<{ option: ReactionOption; reactions: ReactionItem[] }>()
  readonly reactionsChange = output<ReactionItem[]>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  private readonly id = `um-reactions-${++nextReactionBarId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly version = signal(0)
  private state: ReactionBarState | undefined
  private controller: ReactionBarController | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: ReactionBarOptions = {
      reactions: this.reactions(),
      defaultReactions: this.defaultReactions(),
      availableReactions: this.availableReactions(),
      allowAdd: this.allowAdd(),
      disabled: this.disabled(),
      size: this.size(),
      locale: this.locale(),
      labels: this.labels(),
      i18n: this.i18n(),
    }
    // Inputs are not readable in the constructor, so the state starts with the first render.
    this.state ??= new ReactionBarState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => {
      this.view()
      this.controller?.update()
    })
    afterNextRender(() => {
      const controller = new ReactionBarController(this.rootEl().nativeElement, this.state!, {
        handlers: () => ({
          onToggle: (item, reactions) => this.toggle.emit({ item, reactions }),
          onAdd: (option, reactions) => this.add.emit({ option, reactions }),
          onReactionsChange: reactions => this.reactionsChange.emit(reactions),
        }),
        render: () => this.version.update(version => version + 1),
      })
      this.controller = controller
      destroyRef.onDestroy(() => controller.dispose())
    })
  }
}
