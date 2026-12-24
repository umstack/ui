import '@umstack/core/css/tabs'
import {
  Component,
  ChangeDetectionStrategy,
  computed,
  inject,
  Injectable,
  input,
} from '@angular/core'
import type { TabsVariant, SemanticColor, Size, Radius } from '@umstack/core'

@Injectable({ providedIn: 'root' })
class TabsIdGenerator {
  private count = 0
  next(): string {
    return `um-tabs-${++this.count}`
  }
}

@Component({
  selector: 'um-tabs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
    '[attr.id]': 'null',
  },
  template: `
    <div
      class="tabs"
      [attr.id]="id() || null"
      [attr.data-variant]="variant() || null"
      [attr.data-color]="color() || null"
      [attr.data-size]="size() || null"
      [attr.data-radius]="radius() || null"
      [attr.data-full-width]="fullWidth() ? '' : null"
    >
      <ng-content />
    </div>
  `,
})
export class UmTabs {
  readonly id = input<string | undefined>(undefined)
  readonly variant = input<TabsVariant | undefined>(undefined)
  readonly color = input<SemanticColor | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly radius = input<Radius | undefined>(undefined)
  readonly fullWidth = input(false)

  private readonly generatedId = inject(TabsIdGenerator).next()
  readonly baseId = computed(() => this.id() || this.generatedId)
}

@Component({
  selector: 'um-tab-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <div
      class="tabs-list"
      role="tablist"
      [attr.aria-label]="ariaLabel() || null"
    >
      <ng-content />
    </div>
  `,
})
export class UmTabList {
  readonly ariaLabel = input<string | undefined>(undefined)
}

@Component({
  selector: 'um-tab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <button
      type="button"
      class="tab"
      role="tab"
      [id]="elementId()"
      [attr.aria-selected]="selected() ? 'true' : 'false'"
      [attr.aria-controls]="controlsId()"
      [attr.data-key]="tabId()"
      [attr.data-selected]="selected() ? 'true' : null"
      [attr.data-disabled]="disabled() ? 'true' : null"
      [disabled]="disabled()"
      [attr.tabindex]="selected() ? 0 : -1"
    >
      <ng-content />
    </button>
  `,
})
export class UmTab {
  readonly tabId = input.required<string>()
  readonly selected = input(false)
  readonly disabled = input(false)

  private readonly tabs = inject(UmTabs, { optional: true })
  private readonly encodedKey = computed(() => encodeURIComponent(this.tabId()))

  protected readonly elementId = computed(() => {
    const base = this.tabs?.baseId()
    return base ? `${base}-tab-${this.encodedKey()}` : `tab-${this.encodedKey()}`
  })

  protected readonly controlsId = computed(() => {
    const base = this.tabs?.baseId()
    return base ? `${base}-panel-${this.encodedKey()}` : `panel-${this.encodedKey()}`
  })
}

@Component({
  selector: 'um-tab-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: 'display: contents',
  },
  template: `
    <div
      class="tab-panel"
      role="tabpanel"
      [id]="elementId()"
      [attr.aria-labelledby]="labelledById()"
      [attr.data-key]="tabId()"
      [attr.data-hidden]="hidden() ? 'true' : null"
      [hidden]="hidden()"
    >
      <ng-content />
    </div>
  `,
})
export class UmTabPanel {
  readonly tabId = input.required<string>()
  readonly hidden = input(false)

  private readonly tabs = inject(UmTabs, { optional: true })
  private readonly encodedKey = computed(() => encodeURIComponent(this.tabId()))

  protected readonly elementId = computed(() => {
    const base = this.tabs?.baseId()
    return base ? `${base}-panel-${this.encodedKey()}` : `panel-${this.encodedKey()}`
  })

  protected readonly labelledById = computed(() => {
    const base = this.tabs?.baseId()
    return base ? `${base}-tab-${this.encodedKey()}` : `tab-${this.encodedKey()}`
  })
}
