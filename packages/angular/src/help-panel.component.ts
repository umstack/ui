import '@umstack/core/css/help-panel'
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
import {
  buildHelpPanelView,
  cls,
  HelpPanelController,
  type HelpPanelArticle,
  type HelpPanelContext,
  type HelpPanelLabels,
  type HelpPanelLink,
  type HelpPanelMode,
  type HelpPanelOptions,
  type HelpPanelShortcut,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type {
  HelpPanelArticle,
  HelpPanelContext,
  HelpPanelLabels,
  HelpPanelLink,
  HelpPanelMode,
  HelpPanelOptions,
  HelpPanelShortcut,
}

@Component({
  selector: 'um-help-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside
      #asideEl
      [class]="cls('help-panel', class())"
      [attr.aria-label]="label() ?? view().labels.panel"
      [attr.data-mode]="mode()"
      [hidden]="!resolvedOpen()"
    >
      <div class="help-panel-header">
        <div class="help-panel-title-wrap">
          <h2 class="help-panel-title">{{ view().context?.title ?? view().labels.panel }}</h2>
          @if (view().context?.summary; as sum) { <p class="help-panel-summary">{{ sum }}</p> }
        </div>
        <button type="button" class="help-panel-close" [attr.aria-label]="view().labels.close" (click)="setOpen(false)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="help-panel-controls">
        <input
          type="search"
          class="help-panel-search"
          [attr.aria-label]="view().labels.search"
          [attr.placeholder]="view().labels.searchPlaceholder"
          [value]="query()"
          (input)="onQueryInput($event)"
        />
        <div class="help-panel-scope">
          <button type="button" class="help-panel-scope-btn" [attr.aria-pressed]="scope() === 'current' && !view().isSearching" (click)="scope.set('current')">
            {{ view().labels.currentPage }}
          </button>
          <button type="button" class="help-panel-scope-btn" [attr.aria-pressed]="scope() === 'all' || view().isSearching" (click)="scope.set('all')">
            {{ view().labels.allTopics }}
          </button>
        </div>
      </div>

      <div class="help-panel-body">
        @if (view().articles.length === 0) {
          <p class="help-panel-empty">{{ view().labels.empty }}</p>
        } @else {
          <div class="help-panel-articles">
            @for (article of view().articles; track (article.contextTitle ?? '') + '-' + article.id) {
              <details class="help-panel-article" [open]="article.defaultOpen || view().isSearching">
                <summary class="help-panel-article-summary">
                  {{ article.title }}
                  @if (article.contextTitle; as ctxTitle) { <span class="help-panel-article-context">{{ ctxTitle }}</span> }
                </summary>
                <p class="help-panel-article-body">{{ article.body }}</p>
              </details>
            }
          </div>
        }

        @if (view().links.length > 0 && !view().isSearching) {
          <div>
            <p class="help-panel-section-heading">{{ view().labels.linksHeading }}</p>
            <ul class="help-panel-links">
              @for (link of view().links; track link.href + '-' + $index) {
                <li>
                  <a
                    class="help-panel-link"
                    [attr.href]="link.href"
                    [attr.target]="link.external ? '_blank' : null"
                    [attr.rel]="link.external ? 'noopener noreferrer' : null"
                  >{{ link.label }}</a>
                </li>
              }
            </ul>
          </div>
        }

        @if (view().shortcuts.length > 0 && !view().isSearching) {
          <div>
            <p class="help-panel-section-heading">{{ view().labels.shortcutsHeading }}</p>
            <ul class="help-panel-shortcuts">
              @for (sc of view().shortcuts; track sc.keys + '-' + $index) {
                <li class="help-panel-shortcut">
                  <span>{{ sc.label }}</span>
                  <kbd class="help-panel-kbd">{{ sc.keys }}</kbd>
                </li>
              }
            </ul>
          </div>
        }
      </div>
    </aside>
  `,
})
export class UmHelpPanel {
  readonly contexts = input<readonly HelpPanelContext[]>([])
  readonly pageKey = input('')
  readonly open = input<boolean | undefined>(undefined)
  readonly defaultOpen = input(true)
  readonly mode = input<HelpPanelMode>('inline')
  readonly label = input<string | undefined>(undefined)
  readonly labels = input<Partial<HelpPanelLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly openChange = output<boolean>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly query = signal('')
  protected readonly scope = signal<'current' | 'all'>('current')
  private readonly internalOpen = signal<boolean | undefined>(undefined)
  private readonly asideEl = viewChild.required<ElementRef<HTMLElement>>('asideEl')
  private controller: HelpPanelController | undefined

  protected readonly resolvedOpen = computed(() => {
    const controlled = this.open()
    if (controlled !== undefined) return controlled
    const internal = this.internalOpen()
    return internal !== undefined ? internal : this.defaultOpen()
  })

  protected readonly view = computed(() =>
    buildHelpPanelView({ contexts: this.contexts(), pageKey: this.pageKey(), labels: this.labels(), i18n: this.i18n() }, this.query(), this.scope()),
  )

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.style.display = 'contents'
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      this.controller = new HelpPanelController({
        root: this.asideEl().nativeElement,
        getOpen: () => this.resolvedOpen(),
        requestClose: () => this.setOpen(false),
      })
      this.controller.connect()
      destroyRef.onDestroy(() => {
        this.controller?.disconnect()
        this.controller = undefined
      })
    })
    afterRenderEffect(() => {
      const ctx = this.view().context
      const lbls = this.view().labels
      untracked(() => this.controller?.syncContext(ctx, lbls))
    })
  }

  protected setOpen(next: boolean): void {
    if (this.open() === undefined) this.internalOpen.set(next)
    this.openChange.emit(next)
  }

  protected onQueryInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value)
  }
}
