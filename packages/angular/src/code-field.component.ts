import '@umstack/core/css/code-field'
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
import { cls, CodeFieldState, connectCodeField, syncCodeField } from '@umstack/core'
import type { CodeFieldDiagnostic, CodeFieldLabels, CodeFieldOptions, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { CodeFieldDiagnostic, CodeFieldLabels }

let nextCodeFieldId = 0

@Component({
  selector: 'um-code-field',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('code-field', class())"
      [attr.data-disabled]="view().disabled ? 'true' : null"
      [attr.data-required]="view().required ? 'true' : null"
      [attr.data-invalid]="view().invalid ? 'true' : null"
    >
      @if (label()) {
        <label [id]="id + '-label'" [for]="id + '-textarea'" class="code-field-label">{{ label() }}</label>
      }
      <div class="code-field-frame">
        <div class="code-field-body">
          <div class="code-field-gutter" aria-hidden="true">
            <span class="code-field-gutter-size">{{ view().lineCount }}</span>
            <div class="code-field-gutter-content">
              <div class="code-field-markers"></div>
              <div class="code-field-lines">{{ view().lineNumbers }}</div>
            </div>
          </div>
          <textarea
            [id]="id + '-textarea'"
            class="code-field-textarea"
            [attr.name]="name() ?? null"
            [rows]="view().rows"
            [attr.placeholder]="view().placeholder || null"
            spellcheck="false"
            autocomplete="off"
            autocapitalize="off"
            dir="ltr"
            [disabled]="view().disabled"
            [readOnly]="view().readOnly"
            [required]="view().behavior === 'native' && view().required"
            [attr.aria-label]="view().textareaLabel ?? null"
            [attr.aria-labelledby]="view().textareaLabelledby ?? null"
            [attr.aria-describedby]="view().describedBy ?? null"
            [attr.aria-required]="view().behavior === 'aria' && view().required ? 'true' : null"
            [attr.aria-invalid]="view().invalid ? 'true' : null"
          ></textarea>
        </div>
        <div class="code-field-bar">
          <div class="code-field-meta">
            @if (view().language) {
              <span class="code-field-language">{{ view().language }}</span>
            }
            <span [id]="id + '-summary'" class="code-field-summary">{{ view().diagnosticSummary }}</span>
          </div>
          <span class="code-field-cursor">{{ view().cursorText }}</span>
        </div>
        <ul [id]="id + '-diagnostics'" class="code-field-diagnostics" [attr.aria-label]="view().labels.diagnostics" [hidden]="view().diagnostics.length === 0">
          @for (diag of view().diagnostics; track diag.index) {
            <li>
              <button
                type="button"
                class="code-field-diagnostic-button"
                [attr.data-severity]="diag.severity"
                [attr.data-code-diagnostic]="diag.index"
                [attr.aria-label]="diag.buttonLabel"
              >
                <span class="code-field-diagnostic-badge">{{ diag.severityText }}</span>
                <span class="code-field-diagnostic-pos">{{ diag.line }}:{{ diag.column }}</span>
                <span class="code-field-diagnostic-message">{{ diag.message }}</span>
              </button>
            </li>
          }
        </ul>
        <p class="code-field-diagnostics-more" [hidden]="!view().moreDiagnostics">{{ view().moreDiagnostics }}</p>
      </div>
      <div class="code-field-helper">
        @if (description()) {
          <p [id]="id + '-description'" class="code-field-description">{{ description() }}</p>
        }
        <p [id]="id + '-error'" class="code-field-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      </div>
      <p class="code-field-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmCodeField {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly language = input<string | undefined>(undefined)
  readonly diagnostics = input<readonly CodeFieldDiagnostic[] | undefined>(undefined)
  readonly rows = input<number | undefined>(undefined)
  readonly tabSize = input<number | undefined>(undefined)
  readonly indentWithTab = input<boolean | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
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
  readonly labels = input<Partial<CodeFieldLabels> | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-code-field-${++nextCodeFieldId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: CodeFieldState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: CodeFieldOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      language: this.language(),
      diagnostics: this.diagnostics(),
      rows: this.rows(),
      tabSize: this.tabSize(),
      indentWithTab: this.indentWithTab(),
      placeholder: this.placeholder(),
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
    this.state ??= new CodeFieldState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncCodeField(this.rootEl().nativeElement, this.view(), this.state!))
    afterNextRender(() => {
      destroyRef.onDestroy(connectCodeField(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
