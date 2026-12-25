import '@umstack/core/css/breadcrumbs'
import { NgTemplateOutlet } from '@angular/common'
import {
  Component,
  ChangeDetectionStrategy,
  input,
} from '@angular/core'
import type { BreadcrumbUnderline, SemanticColor, Size, Radius } from '@umstack/core'
import { injectI18n } from './i18n.js'

@Component({
  selector: 'um-breadcrumbs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <nav [attr.aria-label]="i18n().t('breadcrumbs.label', 'Breadcrumb')">
      <ol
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
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly color = input<SemanticColor | 'foreground' | undefined>(undefined)
  readonly underline = input<BreadcrumbUnderline | undefined>(undefined)
  readonly disabled = input(false)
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
        <a class="breadcrumb-link" [href]="href()">
          <ng-container [ngTemplateOutlet]="label" />
        </a>
      } @else {
        <span>
          <ng-container [ngTemplateOutlet]="label" />
        </span>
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
