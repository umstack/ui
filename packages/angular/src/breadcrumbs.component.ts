import '@umstack/core/css/breadcrumbs'
import { NgTemplateOutlet } from '@angular/common'
import {
  afterRenderEffect,
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  ElementRef,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core'
import { BreadcrumbsCollapseController } from '@umstack/core'
import type { BreadcrumbsCollapseOptions, BreadcrumbUnderline, SemanticColor, Size, Radius } from '@umstack/core'
import { injectI18n } from './i18n.js'

@Component({
  selector: 'um-breadcrumbs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <nav [attr.aria-label]="ariaLabel() ?? i18n().t('breadcrumbs.label', 'Breadcrumb')">
      <ol
        #listEl
        class="breadcrumbs"
        [attr.data-size]="size() || null"
        [attr.data-radius]="radius() || null"
        [attr.data-color]="color() || null"
        [attr.data-underline]="underline() || null"
        [attr.data-disabled]="disabled() ? 'true' : null"
      >
        <ng-content />
      </ol>
    </nav>
  `,
})
export class UmBreadcrumbs {
  protected readonly i18n = injectI18n()
  /** Name of the navigation for screen readers. Set it when a page has more than one path. Default: "Breadcrumb". */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' })
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly color = input<SemanticColor | 'foreground' | undefined>(undefined)
  readonly underline = input<BreadcrumbUnderline | undefined>(undefined)
  readonly disabled = input(false)
  readonly maxItems = input<number | undefined>(undefined)
  readonly itemsBeforeCollapse = input<number | undefined>(undefined)
  readonly itemsAfterCollapse = input<number | undefined>(undefined)
  readonly expandLabel = input<string | undefined>(undefined)
  readonly collapsedMenuLabel = input<string | undefined>(undefined)

  private readonly listEl = viewChild<ElementRef<HTMLOListElement>>('listEl')
  private controller: BreadcrumbsCollapseController | undefined

  constructor() {
    const destroyRef = inject(DestroyRef)
    destroyRef.onDestroy(() => {
      this.controller?.disconnect()
      this.controller = undefined
    })

    afterRenderEffect(() => {
      const maxItems = this.maxItems()
      const options: BreadcrumbsCollapseOptions = {
        maxItems,
        itemsBeforeCollapse: this.itemsBeforeCollapse(),
        itemsAfterCollapse: this.itemsAfterCollapse(),
        expandLabel: this.expandLabel(),
        collapsedMenuLabel: this.collapsedMenuLabel(),
        i18n: this.i18n(),
      }
      this.disabled()
      untracked(() => {
        const list = this.listEl()?.nativeElement
        if (!list) return
        if (maxItems === undefined) {
          this.controller?.disconnect()
          this.controller = undefined
          return
        }
        if (!this.controller) {
          this.controller = new BreadcrumbsCollapseController(list, options)
          this.controller.connect()
        } else {
          this.controller.update(options)
        }
      })
    })
  }
}

@Component({
  selector: 'um-breadcrumb-item',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <li
      class="breadcrumb-item"
      [attr.data-current]="isCurrent() ? '' : null"
      [attr.aria-current]="isCurrent() ? 'page' : null"
    >
      <ng-content select="[startContent]" />
      @if (href() && !isCurrent()) {
        <a class="breadcrumb-link" [href]="href()"><ng-container [ngTemplateOutlet]="label" /></a>
      } @else {
        <span><ng-container [ngTemplateOutlet]="label" /></span>
      }
      <!-- Angular fills only one default slot, so the link and the plain text share it. -->
      <ng-template #label><ng-content /></ng-template>
      <ng-content select="[endContent]" />
      @if (!isCurrent()) {
        <span class="breadcrumb-separator" aria-hidden="true">
          <ng-content select="[separator]">
            <svg class="um-mirror-rtl"
              viewBox="0 0 24 24"
              width="1em"
              height="1em"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <polyline points="9 6 15 12 9 18" />
            </svg>
          </ng-content>
        </span>
      }
    </li>
  `,
})
export class UmBreadcrumbItem {
  readonly href = input<string | undefined>(undefined)
  readonly isCurrent = input(false)
  readonly disabled = input(false)
}
