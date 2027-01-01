import '@umstack/core/css/table-of-contents'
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
} from '@angular/core'
import {
  acceptsSelection,
  cls,
  flattenTocItems,
  resolveTocActiveId,
  TableOfContentsController,
  type FlatTocItem,
  type TableOfContentsOptions,
  type TocItem,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { FlatTocItem, TableOfContentsOptions, TocItem }

@Component({
  selector: 'um-table-of-contents',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav [class]="cls('toc', class())" [attr.aria-label]="label() ?? i18n().t('navigation.onThisPage', 'On this page')">
      @if (title()) {
        <p class="toc-title">{{ title() }}</p>
      }
      <ol class="toc-list">
        @for (item of flat(); track item.id) {
          <li class="toc-item">
            <a
              class="toc-link"
              [attr.href]="'#' + item.id"
              [attr.data-id]="item.id"
              [attr.data-depth]="item.depth > 0 ? item.depth : null"
              [attr.data-active]="item.id === resolvedId() ? 'true' : null"
              [attr.aria-current]="item.id === resolvedId() ? 'location' : null"
              (click)="chooseId(item.id, $event)"
            >{{ item.label }}</a>
          </li>
        }
      </ol>
    </nav>
  `,
})
export class UmTableOfContents {
  readonly items = input<readonly TocItem[]>([])
  readonly label = input<string | undefined>(undefined)
  readonly title = input<string | undefined>(undefined)
  readonly activeId = input<string | undefined>(undefined)
  readonly defaultActiveId = input<string | undefined>(undefined)
  readonly offset = input(96)
  readonly class = input<string | undefined>(undefined)

  readonly activeIdChange = output<string>()
  readonly activeChange = output<string>()

  protected readonly cls = cls
  protected readonly i18n = injectI18n()
  protected readonly flat = computed(() => flattenTocItems(this.items()))
  private readonly internalId = signal<string | undefined>(undefined)
  private controller: TableOfContentsController | undefined

  protected readonly resolvedId = computed(() =>
    resolveTocActiveId(this.flat(), this.activeId(), this.internalId() ?? this.defaultActiveId()),
  )

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.style.display = 'contents'
    const destroyRef = inject(DestroyRef)
    afterNextRender(() => {
      this.controller = new TableOfContentsController({
        getItems: () => this.flat(),
        getOffset: () => this.offset(),
        onActive: id => this.selectId(id),
      })
      this.controller.connect()
      destroyRef.onDestroy(() => {
        this.controller?.disconnect()
        this.controller = undefined
      })
    })
    afterRenderEffect(() => {
      this.flat()
      this.offset()
      untracked(() => this.controller?.refresh())
    })
  }

  protected chooseId(id: string, event: Event): void {
    if (acceptsSelection(event)) this.controller?.choose(id)
  }

  private selectId(id: string): void {
    if (this.activeId() === undefined) this.internalId.set(id)
    this.activeIdChange.emit(id)
    this.activeChange.emit(id)
  }
}
