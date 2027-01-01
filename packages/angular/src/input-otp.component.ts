import '@umstack/core/css/input-otp'
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
  type OutputRef,
} from '@angular/core'
import type { SemanticColor, Size } from '@umstack/core'
import { injectI18n } from './i18n.js'

function buildCells(value: string, length: number): string[] {
  const digits = value.replace(/\D/g, '').slice(0, length)
  return Array.from({ length }, (_, index) => digits[index] ?? '')
}

@Component({
  selector: 'um-input-otp',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <div
      #wrapperEl
      class="input-otp"
      role="group"
      [attr.aria-label]="ariaLabel() || i18n().t('inputOtp.label', 'One-time password')"
      [attr.data-color]="color() || null"
      [attr.data-size]="size() || null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [attr.data-readonly]="readOnly() ? 'true' : null"
    >
      @if (name()) {
        <input
          type="hidden"
          [attr.name]="name()"
          [value]="joinedValue()"
          [disabled]="disabled()"
        />
      }
      @for (cell of cells(); track $index) {
        <input
          #cellEl
          class="input-otp-cell"
          type="text"
          inputmode="numeric"
          [maxLength]="$index === 0 ? resolvedLength() : 1"
          pattern="[0-9]"
          [autocomplete]="$index === 0 ? 'one-time-code' : 'off'"
          [attr.aria-label]="i18n().t('inputOtp.digit', 'Digit {index} of {length}', { index: $index + 1, length: resolvedLength() })"
          [defaultValue]="initialCells()[$index] ?? ''"
          [value]="cell"
          [disabled]="disabled()"
          [readOnly]="readOnly()"
          (input)="onInput($index, $event)"
          (keydown)="onKeydown($index, $event)"
          (paste)="onPaste($event)"
          (focus)="onFocus($event)"
        />
      }
    </div>
  `,
})
export class UmInputOtp {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  protected readonly i18n = injectI18n()
  readonly name = input<string | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly length = input(6)
  readonly disabled = input(false)
  readonly readOnly = input(false)
  readonly value = model('')

  readonly valueChange: OutputRef<string> = this.value
  readonly complete = output<string>()

  private readonly wrapperEl = viewChild<ElementRef<HTMLDivElement>>('wrapperEl')
  readonly cellEls = viewChildren<ElementRef<HTMLInputElement>>('cellEl')

  protected readonly resolvedLength = computed(() => {
    const raw = this.length()
    return Number.isFinite(raw) ? Math.max(1, Math.floor(raw)) : 6
  })

  private readonly localCells = signal<string[]>([])
  private lastCompleted: string | null = null
  /** Native form reset restores each cell to its default, so the defaults must hold the starting code. */
  private readonly initialValue = signal('')
  protected readonly initialCells = computed(() => buildCells(this.initialValue(), this.resolvedLength()))

  readonly cells = computed(() => {
    const len = this.resolvedLength()
    const raw = this.value() || ''
    const normalized = raw.replace(/\D/g, '').slice(0, len)
    const local = this.localCells()
    if (local.length === len && local.join('') === normalized) {
      return local
    }
    return buildCells(normalized, len)
  })

  protected readonly joinedValue = computed(() => this.cells().join(''))

  constructor() {
    const destroyRef = inject(DestroyRef)

    effect(() => {
      const joined = this.joinedValue()
      const len = this.resolvedLength()
      if (joined.length < len && this.lastCompleted !== null) {
        this.lastCompleted = null
      }
    })

    afterNextRender(() => {
      this.initialValue.set(untracked(this.value) || '')
      const initialJoined = untracked(this.joinedValue)
      const initialLen = untracked(this.resolvedLength)
      this.lastCompleted = initialJoined.length === initialLen ? initialJoined : null

      const form = this.cellEls()[0]?.nativeElement.form ?? this.wrapperEl()?.nativeElement.closest('form')
      if (!form) return
      let active = true
      const onReset = (event: Event) => {
        // Wait for later listeners, which may cancel, and for the browser's own reset.
        setTimeout(() => {
          if (!active || event.defaultPrevented) return
          const len = untracked(this.resolvedLength)
          const resetCells = buildCells(untracked(this.initialValue), len)
          const resetJoined = resetCells.join('')
          this.lastCompleted = resetJoined.length === len ? resetJoined : null
          this.localCells.set(resetCells)
          this.value.set(resetJoined)
        })
      }
      form.addEventListener('reset', onReset)
      destroyRef.onDestroy(() => {
        active = false
        form.removeEventListener('reset', onReset)
      })
    })
  }

  private updateCells(next: string[]): void {
    const len = this.resolvedLength()
    const nextJoined = next.join('')
    this.localCells.set(next)
    this.value.set(nextJoined)
    if (nextJoined.length === len) {
      if (this.lastCompleted !== nextJoined) {
        this.lastCompleted = nextJoined
        this.complete.emit(nextJoined)
      }
    } else {
      this.lastCompleted = null
    }
  }

  onInput(index: number, event: Event): void {
    const target = event.target as HTMLInputElement
    const current = this.cells()
    if (this.disabled() || this.readOnly()) {
      target.value = current[index] ?? ''
      return
    }
    const raw = target.value
    if (raw && !/^\d+$/.test(raw)) {
      target.value = current[index] ?? ''
      return
    }

    const len = this.resolvedLength()
    const next = [...current]
    if (raw) {
      for (let offset = 0; offset < raw.length && index + offset < len; offset++) {
        next[index + offset] = raw[offset]!
      }
      target.value = next[index] ?? ''
    } else {
      next[index] = ''
    }

    this.updateCells(next)

    if (raw) {
      const focusIndex = Math.min(index + raw.length, len - 1)
      this.cellEls()[focusIndex]?.nativeElement.focus()
    }
  }

  onKeydown(index: number, event: KeyboardEvent): void {
    if (this.disabled()) return
    const len = this.resolvedLength()
    const els = this.cellEls()
    const current = this.cells()

    if (event.key === 'Backspace') {
      if (this.readOnly()) return
      event.preventDefault()
      const target = current[index] || index === 0 ? index : index - 1
      if (current[target] !== '') {
        const next = [...current]
        next[target] = ''
        this.updateCells(next)
      }
      els[target]?.nativeElement.focus()
    } else if (event.key === 'ArrowLeft' && index > 0) {
      // rtl: codes are laid out left to right on every page, so arrows stay physical.
      event.preventDefault()
      els[index - 1]?.nativeElement.focus()
    } else if (event.key === 'ArrowRight' && index < len - 1) {
      event.preventDefault()
      els[index + 1]?.nativeElement.focus()
    }
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault()
    if (this.disabled() || this.readOnly()) return
    const data = event.clipboardData?.getData('text') || ''
    const len = this.resolvedLength()
    const digits = data.replace(/\D/g, '').slice(0, len)
    // Pasted text without digits must not erase the code already entered.
    if (!digits) return
    this.updateCells(buildCells(digits, len))
    const focusIndex = Math.min(digits.length, len - 1)
    this.cellEls()[focusIndex]?.nativeElement.focus()
  }

  onFocus(event: FocusEvent): void {
    ;(event.target as HTMLInputElement).select()
  }
}
