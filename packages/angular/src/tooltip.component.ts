import { describeTooltipTrigger, tooltipPlacementSide } from '@umstack/core'
import '@umstack/core/css/tooltip'
import {
  ChangeDetectionStrategy,
  Component,
  input,
  viewChild,
  afterRenderEffect,
  ElementRef,
  OnDestroy,
} from '@angular/core'
import type { TooltipPlacement, TooltipColor, Radius } from '@umstack/core'
import { injectI18n } from './i18n.js'

let tooltipCounter = 0

@Component({
  selector: 'um-tooltip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: inline' },
  template: `
    <span
      #triggerEl
      class="tooltip-trigger"
      [style.anchor-name]="anchorName"
      [attr.aria-describedby]="!isDisabled() ? id : null"
      [attr.data-disabled]="isDisabled() ? '' : null"
      (pointerenter)="showTooltip(delay())"
      (pointerleave)="hideTooltip(closeDelay())"
      (focusin)="showTooltip(delay())"
      (focusout)="handleFocusout()"
      (keydown)="handleKeydown($event)"
    >
      <ng-content />
    </span>
    <div
      #tooltipEl
      [id]="id"
      class="tooltip"
      [attr.dir]="i18n().hasProvider ? i18n().direction : null"
      popover="manual"
      [attr.data-color]="color()"
      [attr.data-radius]="radius()"
      [attr.data-placement]="placement()"
      [attr.data-side]="side()"
      [style.position-anchor]="anchorName"
      [style.--tooltip-offset.px]="offset()"
      [attr.role]="!isDisabled() ? 'tooltip' : null"
      [attr.aria-hidden]="isDisabled() ? 'true' : null"
      [attr.data-disabled]="isDisabled() ? '' : null"
      [attr.data-show-arrow]="showArrow() ? '' : null"
      [attr.data-disable-animation]="disableAnimation() ? '' : null"
    >
      @if (showArrow()) {
        <span class="tooltip-arrow" aria-hidden="true"></span>
      }
      <div class="tooltip-content">{{ content() }}</div>
    </div>
  `,
})
export class UmTooltip implements OnDestroy {
  content = input.required<string>()
  color = input<TooltipColor>()
  radius = input<Radius>('sm')
  placement = input<TooltipPlacement>('top')
  delay = input(0)
  closeDelay = input(0)
  showArrow = input(false)
  isDisabled = input(false)
  disableAnimation = input(false)

  private tooltipElRef = viewChild<ElementRef<HTMLElement>>('tooltipEl')
  private triggerElRef = viewChild<ElementRef<HTMLElement>>('triggerEl')
  protected readonly i18n = injectI18n()
  private showTimeoutId: ReturnType<typeof setTimeout> | undefined
  private hideTimeoutId: ReturnType<typeof setTimeout> | undefined

  readonly id: string
  readonly anchorName: string
  protected side() { return tooltipPlacementSide(this.placement()) }
  protected offset() { return this.showArrow() ? 7 : 3 }

  constructor() {
    const count = tooltipCounter++
    this.id = `um-tooltip-${count}`
    this.anchorName = `--um-tooltip-anchor-${count}`

    afterRenderEffect(onCleanup => {
      const trigger = this.triggerElRef()?.nativeElement
      if (trigger && !this.isDisabled()) onCleanup(describeTooltipTrigger(trigger, this.id))
    })
  }

  private clearTimeouts() {
    if (this.showTimeoutId) { clearTimeout(this.showTimeoutId); this.showTimeoutId = undefined }
    if (this.hideTimeoutId) { clearTimeout(this.hideTimeoutId); this.hideTimeoutId = undefined }
  }

  showTooltip(delayMs: number) {
    if (this.isDisabled()) return
    this.clearTimeouts()
    this.showTimeoutId = setTimeout(() => {
      const el = this.tooltipElRef()?.nativeElement
      if (!el) return
      try { if (!el.matches(':popover-open')) el.showPopover() } catch {}
      el.setAttribute('data-open', '')
      this.triggerElRef()?.nativeElement?.setAttribute('data-open', '')
      this.showTimeoutId = undefined
    }, delayMs)
  }

  hideTooltip(delayMs: number) {
    this.clearTimeouts()
    this.hideTimeoutId = setTimeout(() => {
      const el = this.tooltipElRef()?.nativeElement
      if (!el) return
      try { if (el.matches(':popover-open')) el.hidePopover() } catch {}
      el.removeAttribute('data-open')
      this.triggerElRef()?.nativeElement?.removeAttribute('data-open')
      this.hideTimeoutId = undefined
    }, delayMs)
  }

  handleFocusout() {
    requestAnimationFrame(() => {
      if (!this.triggerElRef()?.nativeElement?.contains(document.activeElement)) {
        this.hideTooltip(this.closeDelay())
      }
    })
  }

  handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') this.hideTooltip(0)
  }

  ngOnDestroy() {
    this.clearTimeouts()
  }
}
