import '@umstack/core/css/log-viewer'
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
import { cls, LogViewerController } from '@umstack/core'
import type { LogEntry, LogLevel, LogViewerLabels, LogViewerOptions } from '@umstack/core'

export type { LogEntry, LogLevel, LogViewerLabels }

@Component({
  selector: 'um-log-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('log-viewer', class())" [attr.aria-label]="label() ?? null"></section>`,
})
export class UmLogViewer {
  readonly entries = input<readonly LogEntry[] | undefined>(undefined)
  readonly text = input<string | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly levels = input<readonly LogLevel[] | undefined>(undefined)
  readonly defaultLevels = input<readonly LogLevel[] | undefined>(undefined)
  readonly query = input<string | undefined>(undefined)
  readonly defaultQuery = input<string | undefined>(undefined)
  readonly follow = input<boolean | undefined>(undefined)
  readonly defaultFollow = input<boolean | undefined>(undefined)
  readonly showLineNumbers = input<boolean | undefined>(undefined)
  readonly showTimestamps = input<boolean | undefined>(undefined)
  readonly wrapLines = input<boolean | undefined>(undefined)
  readonly hideCopyButton = input<boolean | undefined>(undefined)
  readonly labels = input<Partial<LogViewerLabels> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly levelsChange = output<LogLevel[]>()
  readonly queryChange = output<string>()
  readonly followChange = output<boolean>()
  readonly copy = output<string>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly options = computed<LogViewerOptions>(() => ({
    entries: this.entries(),
    text: this.text(),
    label: this.label(),
    levels: this.levels(),
    defaultLevels: this.defaultLevels(),
    query: this.query(),
    defaultQuery: this.defaultQuery(),
    follow: this.follow(),
    defaultFollow: this.defaultFollow(),
    showLineNumbers: this.showLineNumbers(),
    showTimestamps: this.showTimestamps(),
    wrapLines: this.wrapLines(),
    hideCopyButton: this.hideCopyButton(),
    labels: this.labels(),
    onLevelsChange: levels => this.levelsChange.emit(levels),
    onQueryChange: query => this.queryChange.emit(query),
    onFollowChange: follow => this.followChange.emit(follow),
    onCopy: text => this.copy.emit(text),
  }))
  private controller: LogViewerController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new LogViewerController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
