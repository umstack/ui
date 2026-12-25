import '@umstack/core/css/typography'
import { NgTemplateOutlet } from '@angular/common'
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import {
  cls,
  normalizeHeadingLevel,
  normalizeTextElement,
  resolveHeadingSize,
  typographyStyle,
  type HeadingLevel,
  type TextElement,
  type TypographyAlign,
  type TypographySize,
  type TypographyTone,
  type TypographyWeight,
  type TypographyWrap,
} from '@umstack/core'

export type {
  HeadingLevel,
  TextElement,
  TypographyAlign,
  TypographySize,
  TypographyTone,
  TypographyWeight,
  TypographyWrap,
}

@Component({
  selector: 'um-text',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <ng-template #body><ng-content /></ng-template>
    @switch (tag()) {
      @case ('span') {
        <span [class]="cls('typography-text', class())" [attr.data-size]="size()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></span>
      }
      @case ('div') {
        <div [class]="cls('typography-text', class())" [attr.data-size]="size()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></div>
      }
      @case ('label') {
        <label [attr.for]="for() ?? null" [class]="cls('typography-text', class())" [attr.data-size]="size()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></label>
      }
      @case ('strong') {
        <strong [class]="cls('typography-text', class())" [attr.data-size]="size()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></strong>
      }
      @case ('em') {
        <em [class]="cls('typography-text', class())" [attr.data-size]="size()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></em>
      }
      @case ('small') {
        <small [class]="cls('typography-text', class())" [attr.data-size]="size()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></small>
      }
      @default {
        <p [class]="cls('typography-text', class())" [attr.data-size]="size()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></p>
      }
    }
  `,
})
export class UmText {
  readonly as = input<TextElement>('p')
  /** Id of the field that `as="label"` names. */
  readonly for = input<string | undefined>(undefined)
  readonly size = input<TypographySize>('md')
  readonly weight = input<TypographyWeight | undefined>(undefined)
  readonly tone = input<TypographyTone | undefined>(undefined)
  readonly align = input<TypographyAlign | undefined>(undefined)
  readonly truncate = input(false)
  readonly clamp = input<number | undefined>(undefined)
  readonly wrap = input<TypographyWrap | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
  protected readonly tag = computed(() => normalizeTextElement(this.as()))
  protected readonly resolvedTone = computed(() => {
    const t = this.tone()
    return t && t !== 'default' ? t : null
  })
  protected readonly clampVal = computed(() => typographyStyle({ clamp: this.clamp() })['--typography-clamp'] ?? null)
}

@Component({
  selector: 'um-heading',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <ng-template #body><ng-content /></ng-template>
    @switch (safeLevel()) {
      @case (1) {
        <h1 [class]="cls('typography-heading', class())" [attr.data-size]="resolvedSize()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></h1>
      }
      @case (3) {
        <h3 [class]="cls('typography-heading', class())" [attr.data-size]="resolvedSize()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></h3>
      }
      @case (4) {
        <h4 [class]="cls('typography-heading', class())" [attr.data-size]="resolvedSize()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></h4>
      }
      @case (5) {
        <h5 [class]="cls('typography-heading', class())" [attr.data-size]="resolvedSize()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></h5>
      }
      @case (6) {
        <h6 [class]="cls('typography-heading', class())" [attr.data-size]="resolvedSize()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></h6>
      }
      @default {
        <h2 [class]="cls('typography-heading', class())" [attr.data-size]="resolvedSize()" [attr.data-weight]="weight() ?? null" [attr.data-tone]="resolvedTone()" [attr.data-align]="align() ?? null" [attr.data-wrap]="wrap() ?? null" [attr.data-truncate]="truncate() ? '' : null" [attr.data-clamp]="clampVal() ? '' : null" [style.--typography-clamp]="clampVal()"><ng-container *ngTemplateOutlet="body" /></h2>
      }
    }
  `,
})
export class UmHeading {
  readonly level = input<HeadingLevel>(2)
  readonly size = input<TypographySize | undefined>(undefined)
  readonly weight = input<TypographyWeight | undefined>(undefined)
  readonly tone = input<TypographyTone | undefined>(undefined)
  readonly align = input<TypographyAlign | undefined>(undefined)
  readonly truncate = input(false)
  readonly clamp = input<number | undefined>(undefined)
  readonly wrap = input<TypographyWrap | undefined>(undefined)
  readonly class = input<string | undefined>(undefined)

  protected readonly cls = cls
  protected readonly safeLevel = computed(() => normalizeHeadingLevel(this.level()))
  protected readonly resolvedSize = computed(() => resolveHeadingSize(this.safeLevel(), this.size()))
  protected readonly resolvedTone = computed(() => {
    const t = this.tone()
    return t && t !== 'default' ? t : null
  })
  protected readonly clampVal = computed(() => typographyStyle({ clamp: this.clamp() })['--typography-clamp'] ?? null)
}
