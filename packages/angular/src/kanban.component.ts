import '@umstack/core/css/dropdown'
import '@umstack/core/css/kanban'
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
import { cls, KanbanController, KanbanState } from '@umstack/core'
import type { KanbanCard, KanbanCardView, KanbanColumn, KanbanLabels, KanbanMove, KanbanMoveEvent } from '@umstack/core'
import { injectI18n } from './i18n.js'

export { moveKanbanCard } from '@umstack/core'
export type { KanbanCard, KanbanCardView, KanbanColumn, KanbanLabels, KanbanMove, KanbanMoveEvent }

@Component({
  selector: 'um-kanban',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('kanban', class())"
      role="group"
      [attr.aria-label]="ariaLabel() ?? label() ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-describedby]="ariaDescribedby() ?? null"
      [attr.data-read-only]="readOnly() ? 'true' : null"
    >
      <div class="kanban-columns" [attr.tabindex]="readOnly() ? 0 : null">
        @for (column of view().columns; track column.key) {
          <div
            class="kanban-column"
            [attr.role]="column.attributes['role']"
            [attr.aria-label]="column.attributes['aria-label']"
            [attr.data-kanban-column]="column.key"
            [attr.data-full]="column.attributes['data-full']"
            [attr.data-over-limit]="column.attributes['data-over-limit']"
            [attr.data-over]="column.attributes['data-over']"
            [attr.data-blocked]="column.attributes['data-blocked']"
          >
            <div class="kanban-header">
              <div class="kanban-title" [attr.role]="column.titleAttributes['role']" [attr.aria-level]="column.titleAttributes['aria-level']">{{ column.column.label }}</div>
              <span class="kanban-count" aria-hidden="true">{{ column.countText }}</span>
              <span class="kanban-hidden">{{ column.countLabel }}</span>
            </div>
            <ul class="kanban-list" [attr.role]="column.listAttributes['role']" [attr.data-drop]="column.listAttributes['data-drop']">
              @for (item of column.cards; track item.key) {
                <li
                  class="kanban-card"
                  [attr.data-kanban-card]="item.key"
                  [attr.data-disabled]="item.attributes['data-disabled']"
                  [attr.data-pending]="item.attributes['data-pending']"
                  [attr.data-lifted]="item.attributes['data-lifted']"
                  [attr.data-drop]="item.attributes['data-drop']"
                >
                  @if (!readOnly()) {
                    <button
                      type="button"
                      class="kanban-control kanban-handle"
                      data-kanban-control="handle"
                      [attr.tabindex]="item.tabIndex"
                      [attr.aria-label]="item.handleAttributes['aria-label']"
                      [attr.aria-description]="item.handleAttributes['aria-description']"
                      [attr.aria-disabled]="item.handleAttributes['aria-disabled']"
                    ></button>
                  }
                  <div class="kanban-content">
                    @if (cardTemplate(); as template) {
                      <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ $implicit: item.card, view: item }" />
                    } @else {
                      {{ item.card.label }}
                      @if (item.card.description) {
                        <span class="kanban-description">{{ item.card.description }}</span>
                      }
                    }
                  </div>
                  @if (!readOnly()) {
                    <button
                      type="button"
                      class="kanban-control"
                      data-kanban-control="menu"
                      [attr.tabindex]="item.tabIndex"
                      [attr.aria-label]="item.menuButtonAttributes['aria-label']"
                      [attr.aria-haspopup]="item.menuButtonAttributes['aria-haspopup']"
                      [attr.aria-expanded]="item.menuButtonAttributes['aria-expanded']"
                      [attr.aria-disabled]="item.menuButtonAttributes['aria-disabled']"
                    ></button>
                  }
                </li>
              }
            </ul>
            <p class="kanban-empty" [hidden]="column.cards.length > 0">{{ view().empty }}</p>
          </div>
        }
      </div>
      @if (!readOnly()) {
        <div class="kanban-menu dropdown" popover="auto" role="menu" [attr.dir]="i18n().hasProvider ? i18n().direction : null" [attr.aria-label]="view().menu.label">
          @for (item of view().menu.items; track item.key) {
            <button
              type="button"
              class="dropdown-item"
              tabindex="-1"
              [attr.role]="item.attributes['role']"
              [attr.aria-disabled]="item.attributes['aria-disabled']"
              [attr.data-disabled]="item.attributes['data-disabled']"
              [attr.data-kanban-item]="item.key"
            >{{ item.label }}@if (item.hint) {<span class="kanban-menu-hint">{{ item.hint }}</span>}</button>
          }
        </div>
      }
    </div>
  `,
})
export class UmKanban {
  readonly columns = input<readonly KanbanColumn[]>([])
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly headingLevel = input<number | undefined>(undefined)
  readonly labels = input<Partial<KanbanLabels> | undefined>(undefined)
  /** Names the board. */
  readonly label = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' })
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' })
  readonly class = input<string | undefined>(undefined)

  /** An output cannot return a promise, so pass it to `move.waitUntil`. */
  readonly move = output<KanbanMoveEvent>()

  /** `<ng-template #card let-card let-view="view">` replaces the label and description of a card. */
  protected readonly cardTemplate = contentChild<TemplateRef<{ $implicit: KanbanCard; view: KanbanCardView }>>('card')
  protected readonly cls = cls
  protected readonly i18n = injectI18n()
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private readonly state = new KanbanState()
  private controller: KanbanController | undefined

  private readonly synced = computed(() => {
    this.state.sync({
      columns: this.columns(),
      readOnly: this.readOnly(),
      headingLevel: this.headingLevel(),
      labels: this.labels(),
      i18n: this.i18n(),
      onMove: move => this.move.emit(move),
    })
    return {}
  })
  protected readonly view = computed(() => {
    this.synced()
    this.version()
    return { columns: this.state.columns, menu: this.state.menu, empty: this.state.labels.empty }
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      const abort = new AbortController()
      this.controller = new KanbanController(this.state, this.rootEl().nativeElement, () => this.version.update(value => value + 1))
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
    this.controller?.focus(options)
  }
}
