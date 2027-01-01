import '@umstack/core/css/text-editor'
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
import { cls, connectTextEditor, syncTextEditor, TextEditorState } from '@umstack/core'
import type { TextEditorFeature, TextEditorLabels, TextEditorOptions, ValidationBehavior } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { TextEditorFeature, TextEditorLabels }

let nextTextEditorId = 0

@Component({
  selector: 'um-text-editor',
  standalone: true,
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('text-editor', class())"
      [attr.data-variant]="variant() ?? 'bordered'"
      [attr.data-disabled]="view().disabled ? 'true' : null"
      [attr.data-readonly]="view().readOnly ? 'true' : null"
      [attr.data-required]="view().required ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [id]="id + '-label'" class="text-editor-label">{{ label() }}</label>
      }
      <div class="text-editor-frame">
        <div class="text-editor-toolbar" role="toolbar" [attr.aria-label]="view().labels.toolbar">
          @for (item of view().toolbar; track item.feature) {
            <button
              type="button"
              class="text-editor-tool"
              [attr.data-editor-feature]="item.feature"
              [disabled]="item.disabled"
              [attr.aria-disabled]="item.unavailable ? 'true' : null"
              [tabIndex]="item.tabIndex"
              [attr.aria-label]="item.label"
              [attr.aria-pressed]="item.toggle ? (item.active ? 'true' : 'false') : null"
              [attr.title]="item.shortcut ? item.label + ' (' + item.shortcut + ')' : item.label"
            >
              {{ item.shortText }}
            </button>
          }
        </div>
        <div class="text-editor-link-bar" role="region" [attr.aria-label]="view().labels.linkPanel" [hidden]="!view().linkDialog.open">
          <div class="text-editor-link-field">
            <label [for]="id + '-link-url'" class="text-editor-link-label">{{ view().labels.linkUrl }}</label>
            <input
              [id]="id + '-link-url'"
              type="text"
              inputmode="url"
              autocomplete="off"
              class="text-editor-link-input text-editor-link-url"
              [attr.placeholder]="view().labels.linkUrlPlaceholder"
              [attr.aria-invalid]="view().linkDialog.error ? 'true' : null"
              [attr.aria-describedby]="view().linkDialog.error ? view().linkDialog.errorId : null"
            />
          </div>
          <div class="text-editor-link-field">
            <label [for]="id + '-link-text'" class="text-editor-link-label">{{ view().labels.linkText }}</label>
            <input [id]="id + '-link-text'" type="text" class="text-editor-link-input text-editor-link-text" [attr.placeholder]="view().labels.linkTextPlaceholder" />
          </div>
          <div class="text-editor-link-actions">
            <button type="button" class="text-editor-link-button" data-editor-link-action="apply">{{ view().labels.linkApply }}</button>
            <button type="button" class="text-editor-link-button" data-editor-link-action="remove" [hidden]="!view().linkDialog.editingExisting">{{ view().labels.linkRemove }}</button>
            <button type="button" class="text-editor-link-button" data-editor-link-action="cancel">{{ view().labels.linkCancel }}</button>
          </div>
          <p [id]="view().linkDialog.errorId" class="text-editor-link-error" role="alert" [hidden]="!view().linkDialog.error">{{ view().linkDialog.error }}</p>
        </div>
        <div
          [id]="id + '-surface'"
          class="text-editor-surface"
          role="textbox"
          aria-multiline="true"
          [attr.contenteditable]="view().locked ? 'false' : 'true'"
          [tabIndex]="view().disabled ? -1 : 0"
          [attr.data-placeholder]="view().placeholder"
          [attr.aria-placeholder]="view().placeholder || null"
          [attr.data-empty]="view().empty ? 'true' : 'false'"
          [attr.aria-label]="view().surfaceLabel ?? null"
          [attr.aria-labelledby]="view().surfaceLabelledby ?? null"
          [attr.aria-describedby]="view().describedBy ?? null"
          [attr.aria-readonly]="view().readOnly ? 'true' : null"
          [attr.aria-disabled]="view().disabled ? 'true' : null"
          [attr.aria-required]="view().required ? 'true' : null"
          [attr.aria-invalid]="view().error ? 'true' : null"
        ></div>
      </div>
      <div class="text-editor-footer">
        <div class="text-editor-helper">
          @if (description()) {
            <p [id]="id + '-description'" class="text-editor-description">{{ description() }}</p>
          }
          <p [id]="id + '-error'" class="text-editor-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
        </div>
        <span class="text-editor-count">{{ view().characterSummary }}</span>
      </div>
      <input
        type="text"
        class="text-editor-validity"
        tabindex="-1"
        aria-hidden="true"
        [readOnly]="view().readOnly"
        [required]="view().behavior === 'native' && view().required"
        [disabled]="view().disabled"
        [value]="view().empty ? '' : 'ok'"
      />
      <input type="hidden" class="text-editor-value" [attr.name]="name() ?? null" [value]="view().value" [disabled]="view().disabled" />
      <p class="text-editor-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmTextEditor {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly features = input<readonly TextEditorFeature[] | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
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
  readonly labels = input<Partial<TextEditorLabels> | undefined>(undefined)
  readonly variant = input<'bordered' | 'flat' | undefined>('bordered')
  readonly name = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-text-editor-${++nextTextEditorId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: TextEditorState | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: TextEditorOptions = {
      value: this.value(),
      defaultValue: this.defaultValue(),
      features: this.features(),
      placeholder: this.placeholder(),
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
    this.state ??= new TextEditorState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => syncTextEditor(this.rootEl().nativeElement, this.view(), this.state!))
    afterNextRender(() => {
      destroyRef.onDestroy(connectTextEditor(this.rootEl().nativeElement, this.state!, {
        onValueChange: value => this.valueChange.emit(value),
        render: () => this.version.update(v => v + 1),
      }))
    })
  }
}
