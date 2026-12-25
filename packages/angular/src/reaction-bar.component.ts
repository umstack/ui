import '@umstack/core/css/reaction-bar'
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
  ReactionBarController,
  cls,
  type ReactionBarLabels,
  type ReactionBarOptions,
  type ReactionItem,
  type ReactionOption,
  type Size,
} from '@umstack/core'

export type { ReactionBarLabels, ReactionBarOptions, ReactionItem, ReactionOption }

@Component({
  selector: 'um-reaction-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<div #rootEl [class]="cls('reaction-bar', class())" role="group" [attr.aria-label]="labels()?.groupLabel ?? 'Reactions'"></div>`,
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
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly options = computed<ReactionBarOptions>(() => ({
    reactions: this.reactions(),
    defaultReactions: this.defaultReactions(),
    availableReactions: this.availableReactions(),
    allowAdd: this.allowAdd(),
    disabled: this.disabled(),
    size: this.size(),
    locale: this.locale(),
    labels: this.labels(),
    onToggle: (item, reactions) => this.toggle.emit({ item, reactions }),
    onAdd: (option, reactions) => this.add.emit({ option, reactions }),
    onReactionsChange: reactions => this.reactionsChange.emit(reactions),
  }))
  private controller: ReactionBarController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new ReactionBarController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
