import '@umstack/core/css/visually-hidden'
import { NgTemplateOutlet } from '@angular/common'
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { cls, normalizeVisuallyHiddenElement, type VisuallyHiddenElement } from '@umstack/core'

export type { VisuallyHiddenElement, VisuallyHiddenOptions } from '@umstack/core'

@Component({
  selector: 'um-visually-hidden',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <ng-template #body><ng-content /></ng-template>
    @if (tag() === 'div') {
      <div [class]="cls('visually-hidden', class())" [attr.data-focusable]="focusable() ? '' : null">
        <ng-container *ngTemplateOutlet="body" />
      </div>
    } @else {
      <span [class]="cls('visually-hidden', class())" [attr.data-focusable]="focusable() ? '' : null">
        <ng-container *ngTemplateOutlet="body" />
      </span>
    }
  `,
})
export class UmVisuallyHidden {
  readonly focusable = input(false)
  readonly as = input<VisuallyHiddenElement>('span')
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
  protected readonly tag = computed(() => normalizeVisuallyHiddenElement(this.as()))
}
