import '@umstack/core/css/emoji-picker'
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
import { cls, EmojiPickerController, EmojiPickerState } from '@umstack/core'
import type {
  EmojiItem,
  EmojiPickerOptions,
  EmojiSkinTone,
  InputVariant,
  Radius,
  Size,
  ValidationBehavior,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { EmojiCategoryId, EmojiItem, EmojiPickerLabels, EmojiSkinTone } from '@umstack/core'

let nextEmojiPickerId = 0

@Component({
  selector: 'um-emoji-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      #rootEl
      [class]="cls('emoji-picker', class())"
      [attr.data-variant]="variant() ?? 'flat'"
      [attr.data-size]="size() ?? 'md'"
      [attr.data-radius]="radius() ?? null"
      [attr.data-full-width]="fullWidth() !== false ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-required]="required() ? 'true' : null"
      [attr.data-invalid]="view().error ? 'true' : null"
    >
      @if (label()) {
        <label [id]="id + '-label'" [attr.for]="view().inline ? null : id + '-trigger'" class="emoji-picker-label">{{ label() }}</label>
      }
      @if (!view().inline) {
        <div class="emoji-picker-control">
          <button
            type="button"
            [id]="id + '-trigger'"
            class="emoji-picker-trigger"
            role="combobox"
            [disabled]="!!disabled()"
            [attr.data-empty]="view().empty ? 'true' : null"
            aria-haspopup="dialog"
            [attr.aria-expanded]="view().open"
            [attr.aria-controls]="id + '-panel'"
            [attr.aria-label]="view().triggerLabel ?? null"
            [attr.aria-labelledby]="view().triggerLabelledby ?? null"
            [attr.aria-describedby]="view().describedBy ?? null"
            [attr.aria-required]="required() ? 'true' : null"
            [attr.aria-readonly]="readOnly() ? 'true' : null"
            [attr.aria-invalid]="view().error ? 'true' : null"
          >
            {{ view().displayText }}
          </button>
          @if (view().showClear) {
            <button type="button" class="emoji-picker-clear" [attr.aria-label]="view().labels.clear">×</button>
          }
        </div>
      }
      <div
        [id]="id + '-panel'"
        class="emoji-picker-panel"
        [attr.popover]="view().inline ? null : 'manual'"
        [attr.role]="view().inline ? 'group' : 'dialog'"
        [attr.aria-label]="view().triggerLabel ?? view().labels.field"
        [attr.aria-labelledby]="view().triggerLabelledby ?? null"
        [attr.aria-describedby]="view().inline ? (view().describedBy ?? null) : null"
        [hidden]="!view().inline && !view().open"
      ></div>
      <input
        type="text"
        class="emoji-picker-value"
        [attr.name]="name() ?? null"
        [value]="view().value"
        [disabled]="!!disabled()"
        [required]="view().behavior === 'native' && !!required()"
        tabindex="-1"
        aria-hidden="true"
        autocomplete="off"
      />
      @if (description()) {
        <p [id]="id + '-description'" class="emoji-picker-description">{{ description() }}</p>
      }
      <p [id]="id + '-error'" class="emoji-picker-error" aria-live="polite" [hidden]="!view().error">{{ view().error }}</p>
      <p class="emoji-picker-status" role="status">{{ view().status }}</p>
    </div>
  `,
})
export class UmEmojiPicker {
  readonly value = input<string | undefined>(undefined)
  readonly defaultValue = input<string | undefined>(undefined)
  readonly inline = input<boolean | undefined>(undefined)
  readonly recent = input<readonly string[] | undefined>(undefined)
  readonly defaultRecent = input<readonly string[] | undefined>(undefined)
  readonly recentStorageKey = input<string | undefined>(undefined)
  readonly maxRecent = input<number | undefined>(undefined)
  readonly skinTone = input<EmojiSkinTone | undefined>(undefined)
  readonly defaultSkinTone = input<EmojiSkinTone | undefined>(undefined)
  readonly columns = input<number | undefined>(undefined)
  readonly emojis = input<readonly EmojiItem[] | undefined>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly clearable = input<boolean | undefined>(undefined)
  readonly required = input<boolean | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(undefined)
  readonly readOnly = input<boolean | undefined>(undefined)
  readonly label = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly errorMessage = input<string | undefined>(undefined)
  readonly validationBehavior = input<ValidationBehavior | undefined>(undefined)
  readonly labels = input<EmojiPickerOptions['labels'] | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined)
  readonly ariaLabelledby = input<string | undefined>(undefined)
  readonly ariaDescribedby = input<string | undefined>(undefined)
  readonly variant = input<InputVariant | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly fullWidth = input<boolean | undefined>(undefined)
  readonly name = input<string | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  readonly valueChange = output<string>()
  readonly recentChange = output<string[]>()
  readonly skinToneChange = output<EmojiSkinTone>()

  protected readonly cls = cls
  private readonly i18n = injectI18n()
  protected readonly id = `um-ep-${++nextEmojiPickerId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLDivElement>>('rootEl')
  private readonly version = signal(0)
  private state: EmojiPickerState | undefined
  private controller: EmojiPickerController | undefined

  private options(): EmojiPickerOptions {
    return {
      value: this.value(),
      defaultValue: this.defaultValue(),
      inline: this.inline(),
      recent: this.recent(),
      defaultRecent: this.defaultRecent(),
      recentStorageKey: this.recentStorageKey(),
      maxRecent: this.maxRecent(),
      skinTone: this.skinTone(),
      defaultSkinTone: this.defaultSkinTone(),
      columns: this.columns(),
      emojis: this.emojis(),
      locale: this.locale(),
      clearable: this.clearable(),
      required: this.required(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
      label: this.label(),
      placeholder: this.placeholder(),
      description: this.description(),
      errorMessage: this.errorMessage(),
      validationBehavior: this.validationBehavior(),
      labels: this.labels(),
      i18n: this.i18n(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledby(),
      ariaDescribedby: this.ariaDescribedby(),
    }
  }

  private ensureState(): EmojiPickerState {
    if (!this.state) this.state = new EmojiPickerState(this.id, this.options())
    return this.state
  }

  protected readonly view = computed(() => {
    this.version()
    const current = this.ensureState()
    current.sync(this.options())
    return current.view
  })

  constructor() {
    afterNextRender(() => {
      const current = this.ensureState()
      this.controller = new EmojiPickerController(this.rootEl().nativeElement, current, {
        onValueChange: value => this.valueChange.emit(value),
        onRecentChange: recent => this.recentChange.emit(recent),
        onSkinToneChange: tone => this.skinToneChange.emit(tone),
        render: () => this.version.update(v => v + 1),
      })
      this.controller.connect()
    })
    afterRenderEffect(() => {
      this.view()
      untracked(() => this.controller?.sync())
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
