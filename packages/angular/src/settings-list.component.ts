import '@umstack/core/css/settings-list'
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
  untracked,
  viewChild,
} from '@angular/core'
import {
  SettingsListController,
  cls,
  type SettingsListItem,
  type SettingsListOptions,
  type Size,
} from '@umstack/core'

export type { SettingsListItem, SettingsListOptions }

@Component({
  selector: 'um-settings-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `<section #rootEl [class]="cls('settings-list', class())" [attr.aria-label]="ariaLabel() ?? null"></section>`,
})
export class UmSettingsList {
  readonly items = input.required<readonly SettingsListItem[]>()
  readonly values = input<Readonly<Record<string, boolean>> | undefined>(undefined)
  readonly defaultValues = input<Readonly<Record<string, boolean>> | undefined>(undefined)
  readonly title = input<string | undefined>(undefined)
  readonly description = input<string | undefined>(undefined)
  readonly ariaLabel = input<string | undefined>(undefined)
  readonly divided = input<boolean | undefined>(true)
  readonly variant = input<'plain' | 'card' | undefined>(undefined)
  readonly size = input<Size | undefined>(undefined)
  readonly disabled = input<boolean | undefined>(false)
  readonly readOnly = input<boolean | undefined>(false)
  readonly disableAnimation = input<boolean | undefined>(false)
  readonly class = input<string | undefined>(undefined)

  readonly itemChange = output<{ id: string; checked: boolean; values: Record<string, boolean> }>()
  readonly valuesChange = output<Record<string, boolean>>()

  protected readonly cls = cls
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly options = computed<SettingsListOptions>(() => ({
    items: this.items(),
    values: this.values(),
    defaultValues: this.defaultValues(),
    title: this.title(),
    description: this.description(),
    ariaLabel: this.ariaLabel(),
    divided: this.divided(),
    variant: this.variant(),
    size: this.size(),
    disabled: this.disabled(),
    readOnly: this.readOnly(),
    disableAnimation: this.disableAnimation(),
    onItemChange: (id, checked, values) => this.itemChange.emit({ id, checked, values }),
    onValuesChange: values => this.valuesChange.emit(values),
  }))
  private controller: SettingsListController | undefined

  constructor() {
    afterRenderEffect(() => {
      this.options()
      const root = this.rootEl().nativeElement
      untracked(() => {
        if (this.controller) {
          this.controller.sync()
          return
        }
        this.controller = new SettingsListController(root, () => untracked(this.options))
        this.controller.connect()
      })
    })
    inject(DestroyRef).onDestroy(() => this.controller?.disconnect())
  }
}
