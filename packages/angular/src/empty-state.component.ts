import {
  Component,
  ChangeDetectionStrategy,
  input,
  TemplateRef,
} from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import {
  cls,
  getEmptyStateIllustration,
} from '@umstack/core'
import type {
  EmptyStateIllustrationName,
  Shadow,
} from '@umstack/core'
import '@umstack/core/css/empty-state'

let nextId = 0
@Component({
  selector: 'um-empty-state',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section
      [class]="cls('empty-state', p.class)"
      [attr.data-size]="p.size ?? 'default'"
      [attr.data-variant]="p.variant ?? 'framed'"
      [attr.data-shadow]="p.shadow"
      [attr.data-disable-animation]="p.disableAnimation ? '' : undefined"
      [attr.aria-labelledby]="id + '-title'"
      [attr.aria-describedby]="p.description ? id + '-description' : undefined"
    >
      @if (!!p.icon) {
        <div class="empty-state-icon" aria-hidden="true">
          <ng-container [ngTemplateOutlet]="p.icon" />
        </div>
      } @else if (illustrationModel) {
        <div class="empty-state-illustration" [attr.data-illustration]="illustrationModel.name" aria-hidden="true">
          <svg [attr.viewBox]="illustrationModel.viewBox" fill="none" aria-hidden="true" focusable="false">
            @for (shape of illustrationModel.shapes; track $index) {
              @if (shape.tag === 'path') {
                <svg:path
                  [attr.d]="shape.attrs['d']"
                  [attr.fill]="shape.attrs['fill']"
                  [attr.stroke]="shape.attrs['stroke']"
                  [attr.stroke-width]="shape.attrs['stroke-width']"
                  [attr.stroke-linecap]="shape.attrs['stroke-linecap']"
                  [attr.stroke-linejoin]="shape.attrs['stroke-linejoin']"
                  [attr.data-tone]="shape.attrs['data-tone']"
                />
              } @else if (shape.tag === 'rect') {
                <svg:rect
                  [attr.x]="shape.attrs['x']"
                  [attr.y]="shape.attrs['y']"
                  [attr.width]="shape.attrs['width']"
                  [attr.height]="shape.attrs['height']"
                  [attr.rx]="shape.attrs['rx']"
                  [attr.fill]="shape.attrs['fill']"
                  [attr.stroke]="shape.attrs['stroke']"
                  [attr.stroke-width]="shape.attrs['stroke-width']"
                  [attr.data-tone]="shape.attrs['data-tone']"
                />
              } @else if (shape.tag === 'circle') {
                <svg:circle
                  [attr.cx]="shape.attrs['cx']"
                  [attr.cy]="shape.attrs['cy']"
                  [attr.r]="shape.attrs['r']"
                  [attr.fill]="shape.attrs['fill']"
                  [attr.stroke]="shape.attrs['stroke']"
                  [attr.stroke-width]="shape.attrs['stroke-width']"
                  [attr.data-tone]="shape.attrs['data-tone']"
                />
              } @else if (shape.tag === 'line') {
                <svg:line
                  [attr.x1]="shape.attrs['x1']"
                  [attr.y1]="shape.attrs['y1']"
                  [attr.x2]="shape.attrs['x2']"
                  [attr.y2]="shape.attrs['y2']"
                  [attr.stroke]="shape.attrs['stroke']"
                  [attr.stroke-width]="shape.attrs['stroke-width']"
                  [attr.stroke-linecap]="shape.attrs['stroke-linecap']"
                  [attr.data-tone]="shape.attrs['data-tone']"
                />
              }
            }
          </svg>
        </div>
      }
      <div class="empty-state-body">
        @if ((p.headingLevel ?? 3) === 1) {
          <h1 class="empty-state-title" [id]="id + '-title'">{{ p.title }}</h1>
        }
        @if ((p.headingLevel ?? 3) === 2) {
          <h2 class="empty-state-title" [id]="id + '-title'">{{ p.title }}</h2>
        }
        @if ((p.headingLevel ?? 3) === 3) {
          <h3 class="empty-state-title" [id]="id + '-title'">{{ p.title }}</h3>
        }
        @if ((p.headingLevel ?? 3) === 4) {
          <h4 class="empty-state-title" [id]="id + '-title'">{{ p.title }}</h4>
        }
        @if ((p.headingLevel ?? 3) === 5) {
          <h5 class="empty-state-title" [id]="id + '-title'">{{ p.title }}</h5>
        }
        @if ((p.headingLevel ?? 3) === 6) {
          <h6 class="empty-state-title" [id]="id + '-title'">{{ p.title }}</h6>
        }
        @if (p.description) {
          <p class="empty-state-description" [id]="id + '-description'">
            {{ p.description }}
          </p>
        }
      </div>
      @if (!!p.action || true) {
        <div class="empty-state-actions">
          <ng-container [ngTemplateOutlet]="p.action" /><ng-content />
        </div>
      }
    </section>
  `,
})
export class UmEmptyState {
  readonly title = input.required<string>()
  readonly description = input<string | undefined>(undefined)
  readonly size = input<'default' | 'compact' | undefined>(undefined)
  readonly variant = input<'framed' | 'unframed' | undefined>(undefined)
  readonly headingLevel = input<1 | 2 | 3 | 4 | 5 | 6 | undefined>(undefined)
  readonly shadow = input<Shadow | undefined>(undefined)
  readonly illustration = input<EmptyStateIllustrationName | undefined>(undefined)
  readonly disableAnimation = input<boolean | undefined>(false)
  readonly icon = input<TemplateRef<unknown> | undefined>(undefined)
  readonly action = input<TemplateRef<unknown> | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)
  readonly id = `um-empty-state-${++nextId}`
  readonly cls = cls
  get illustrationModel() {
    return this.icon() ? undefined : getEmptyStateIllustration(this.illustration())
  }
  get p() {
    return {
      title: this.title(),
      description: this.description(),
      size: this.size(),
      variant: this.variant(),
      headingLevel: this.headingLevel(),
      shadow: this.shadow(),
      illustration: this.illustration(),
      disableAnimation: this.disableAnimation(),
      icon: this.icon(),
      action: this.action(),
      class: this.class(),
    }
  }
}
