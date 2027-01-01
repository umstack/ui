import '@umstack/core/css/markdown-editor'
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
import { cls, connectMarkdownEditor, MarkdownEditorState, syncMarkdownEditor } from '@umstack/core'
import type { MarkdownEditorLabels, MarkdownEditorMode, MarkdownEditorOptions, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { MarkdownEditorLabels, MarkdownEditorMode }

let nextMarkdownEditorId = 0

@Component({
  selector: 'um-markdown-editor',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('markdown-editor', class())"
      [attr.data-mode]="view().mode"
      [attr.data-disabled]="view().disabled ? 'true' : null"
      [attr.data-required]="view().required ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [id]="id + '-label'" [for]="id + '-textarea'" class="markdown-editor-label">{{ label() }}</label>
      }
      <div class="markdown-editor-frame">
        <div class="markdown-editor-header">
          <div class="markdown-editor-toolbar" role="toolbar" [attr.aria-label]="view().labels.toolbar">
            @for (tool of view().tools; track tool.action) {
              <button
                type="button"
                class="markdown-editor-tool"
                [attr.data-markdown-action]="tool.action"
                [disabled]="tool.disabled"
                [tabIndex]="tool.tabIndex"
                [attr.aria-label]="tool.label"
                [attr.title]="tool.shortcut ? tool.label + ' (' + tool.shortcut + ')' : tool.label"
              >
                {{ tool.shortText }}
              </button>
            }
          </div>
          <div class="markdown-editor-modes" role="group" [attr.aria-label]="view().labels.modeGroup">
            @for (item of view().modes; track item.mode) {
              <button
                type="button"
                class="markdown-editor-mode"
                [attr.data-markdown-mode]="item.mode"
                [disabled]="view().disabled"
                [attr.aria-pressed]="item.active ? 'true' : 'false'"
              >
                {{ item.label }}
              </button>
            }
          </div>
        </div>
        <div class="markdown-editor-panes">
          <div class="markdown-editor-pane markdown-editor-write-pane" [hidden]="!view().showWrite">
            <textarea
              [id]="id + '-textarea'"
              class="markdown-editor-textarea"
              [attr.name]="name() ?? null"
              [rows]="view().rows"
              [attr.placeholder]="view().placeholder || null"
              [disabled]="view().disabled"
              [readOnly]="view().readOnly"
              [required]="view().behavior === 'native' && view().required"
              [attr.maxlength]="view().maxLength ?? null"
              [attr.aria-label]="view().textareaLabel ?? null"
              [attr.aria-labelledby]="view().textareaLabelledby ?? null"
              [attr.aria-describedby]="view().describedBy ?? null"
              [attr.aria-required]="view().behavior === 'aria' && view().required ? 'true' : null"
              [attr.aria-invalid]="view().error ? 'true' : null"
            ></textarea>
          </div>
          <div class="markdown-editor-pane markdown-editor-preview-pane" role="region" [attr.aria-label]="view().labels.previewRegion" [hidden]="!view().showPreview">
            <div class="markdown-editor-preview-content"></div>
          </div>
        </div>
      </div>
      <div class="markdown-editor-helper">
        @if (description()) {
          <p [id]="id + '-description'" class="markdown-editor-description">{{ description() }}</p>
        }
        <p [id]="id + '-error'" class="markdown-editor-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      <p class="markdown-editor-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmMarkdownEditor {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly mode = input<MarkdownEditorMode | undefined>(undefined)
  readonly defaultMode = input<MarkdownEditorMode | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly rows = input<number | undefined>(undefined)
  readonly maxLength = input<number | undefined>(undefined)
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
  readonly labels = input<Partial<MarkdownEditorLabels> | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly modeChange = output<MarkdownEditorMode>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-markdown-editor-${++nextMarkdownEditorId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: MarkdownEditorState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: MarkdownEditorOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      mode: this.mode(),
      defaultMode: this.defaultMode(),
      placeholder: this.placeholder(),
      rows: this.rows(),
      maxLength: this.maxLength(),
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
      labels: this.labels(),
      i18n: this.i18n(),
    }
    this.state ??= new MarkdownEditorState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncMarkdownEditor(this.rootEl().nativeElement, this.view(), this.state!))
    afterNextRender(() => {
      destroyRef.onDestroy(connectMarkdownEditor(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        onModeChange: mode => this.modeChange.emit(mode),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
