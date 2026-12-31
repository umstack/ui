import '@umstack/core/css/split-tabs'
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
  signal,
  untracked,
  viewChild,
} from '@angular/core'
import {
  cls,
  observeSplitTabsMode,
  splitTabsFocusedSide,
  splitTabsNextSide,
  splitTabsPreset,
  splitTabsStyle,
  type ContainerBreakpoint,
  type SplitSide,
  type SplitTabsMode,
} from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { ContainerBreakpoint, SplitSide, SplitTabsMode }

let nextSplitId = 0

@Component({
  selector: 'um-split-tabs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      #rootEl
      [class]="cls('split-tabs', class())"
      [attr.data-breakpoint]="presetBreakpoint()"
      [attr.data-mode]="mode() ?? null"
      [style.--split-ratio]="styles()['--split-ratio'] ?? null"
      [style.--split-gap]="styles()['--split-gap'] ?? null"
    >
      <div
        class="split-tabs-tablist"
        role="tablist"
        [attr.aria-label]="label() ?? i18n().t('splitTabs.label', 'Panels')"
        (keydown)="onKeyDown($event)"
      >
        <button
          #startTabEl
          [id]="uid + '-tab-start'"
          type="button"
          role="tab"
          class="split-tabs-tab"
          [attr.aria-selected]="startSelected()"
          [attr.aria-controls]="uid + '-panel-start'"
          [attr.tabindex]="startSelected() ? 0 : -1"
          (click)="selectSide('start')"
        >{{ startLabel() }}</button>
        <button
          #endTabEl
          [id]="uid + '-tab-end'"
          type="button"
          role="tab"
          class="split-tabs-tab"
          [attr.aria-selected]="!startSelected()"
          [attr.aria-controls]="uid + '-panel-end'"
          [attr.tabindex]="startSelected() ? -1 : 0"
          (click)="selectSide('end')"
        >{{ endLabel() }}</button>
      </div>
      <div class="split-tabs-panels">
        <section
          [id]="uid + '-panel-start'"
          class="split-tabs-panel"
          data-side="start"
          [attr.data-inactive]="startSelected() ? null : 'true'"
          [attr.role]="isTabs() ? 'tabpanel' : 'region'"
          [attr.aria-labelledby]="isTabs() ? uid + '-tab-start' : null"
          [attr.aria-label]="isTabs() ? null : startLabel()"
          [hidden]="isTabs() && !startSelected()"
        >
          <ng-content select="[start]" />
        </section>
        <section
          [id]="uid + '-panel-end'"
          class="split-tabs-panel"
          data-side="end"
          [attr.data-inactive]="startSelected() ? 'true' : null"
          [attr.role]="isTabs() ? 'tabpanel' : 'region'"
          [attr.aria-labelledby]="isTabs() ? uid + '-tab-end' : null"
          [attr.aria-label]="isTabs() ? null : endLabel()"
          [hidden]="isTabs() && startSelected()"
        >
          <ng-content select="[end]" />
        </section>
      </div>
    </div>
  `,
})
export class UmSplitTabs {
  readonly startLabel = input.required<string>()
  readonly endLabel = input.required<string>()
  readonly label = input<string | undefined>(undefined)
  readonly breakpoint = input<ContainerBreakpoint | number | undefined>(undefined)
  readonly ratio = input<string | undefined>(undefined)
  readonly gap = input<number | string | undefined>(undefined)
  readonly activeSide = input<SplitSide | undefined>(undefined)
  readonly defaultActiveSide = input<SplitSide>('start')
  readonly class = input<string | undefined>(undefined)

  readonly activeSideChange = output<SplitSide>()
  readonly modeChange = output<SplitTabsMode>()

  protected readonly cls = cls
  protected readonly i18n = injectI18n()
  protected readonly uid = `um-ng-split-${++nextSplitId}`

  private readonly uncontrolledSide = signal<SplitSide | undefined>(undefined)
  protected readonly mode = signal<SplitTabsMode | undefined>(undefined)

  protected readonly currentSide = computed<SplitSide>(() =>
    this.activeSide() ?? this.uncontrolledSide() ?? this.defaultActiveSide(),
  )
  protected readonly startSelected = computed(() => this.currentSide() === 'start')
  protected readonly isTabs = computed(() => this.mode() === 'tabs')
  protected readonly presetBreakpoint = computed(() => splitTabsPreset(this.breakpoint()) ?? null)
  protected readonly styles = computed(() => splitTabsStyle({ ratio: this.ratio(), gap: this.gap() }))

  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly startTabEl = viewChild<ElementRef<HTMLButtonElement>>('startTabEl')
  private readonly endTabEl = viewChild<ElementRef<HTMLButtonElement>>('endTabEl')
  private stop: (() => void) | undefined

  constructor() {
    afterRenderEffect(() => {
      const node = this.rootEl().nativeElement
      this.breakpoint()
      untracked(() => {
        this.stop?.()
        this.stop = observeSplitTabsMode(
          node,
          () => this.breakpoint(),
          nextMode => {
            const focused = nextMode === 'tabs' ? splitTabsFocusedSide(node) : undefined
            if (focused) this.selectSide(focused)
            this.mode.set(nextMode)
            this.modeChange.emit(nextMode)
          },
        )
      })
    })
    inject(DestroyRef).onDestroy(() => {
      this.stop?.()
      this.stop = undefined
    })
  }

  protected selectSide(next: SplitSide, focusTab = false): void {
    const prev = this.currentSide()
    if (this.activeSide() === undefined) this.uncontrolledSide.set(next)
    if (focusTab) (next === 'start' ? this.startTabEl() : this.endTabEl())?.nativeElement.focus()
    if (next !== prev) this.activeSideChange.emit(next)
  }

  protected onKeyDown(event: KeyboardEvent): void {
    const next = splitTabsNextSide(this.currentSide(), event, event.currentTarget as Element)
    if (!next) return
    event.preventDefault()
    this.selectSide(next, true)
  }
}
