import '@umstack/core/css/settings-list'
import {
  afterNextRender,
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
  viewChild,
} from '@angular/core'
import {
  SettingsListController,
  SettingsListState,
  cls,
  type SettingsListItem,
  type SettingsListOptions,
  type Size,
} from '@umstack/core'

export type { SettingsListItem, SettingsListOptions }

let nextSettingsListId = 0

@Component({
  selector: 'um-settings-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <section
      #rootEl
      [class]="cls('settings-list', class())"
      [attr.aria-label]="view().ariaLabel ?? null"
      [attr.aria-labelledby]="view().labelledBy ?? null"
      [attr.aria-describedby]="view().describedBy ?? null"
      [attr.data-variant]="view().variant"
      [attr.data-size]="view().size"
      [attr.data-divided]="view().divided ? '' : null"
      [attr.data-disabled]="disabled() ? '' : null"
      [attr.data-disable-animation]="disableAnimation() ? '' : null"
    >
      @if (view().title || view().description) {
        <div class="settings-list-header">
          @if (view().title) {
            @switch (view().headingLevel) {
              @case (2) { <h2 [id]="view().titleId" class="settings-list-title">{{ view().title }}</h2> }
              @case (4) { <h4 [id]="view().titleId" class="settings-list-title">{{ view().title }}</h4> }
              @case (5) { <h5 [id]="view().titleId" class="settings-list-title">{{ view().title }}</h5> }
              @case (6) { <h6 [id]="view().titleId" class="settings-list-title">{{ view().title }}</h6> }
              @default { <h3 [id]="view().titleId" class="settings-list-title">{{ view().title }}</h3> }
            }
          }
          @if (view().description) {
            <p [id]="view().descriptionId" class="settings-list-description">{{ view().description }}</p>
          }
        </div>
      }
      <ul class="settings-list-items" role="list">
        @for (row of view().rows; track row.id) {
          <li
            class="settings-list-row"
            [attr.data-item-id]="row.id"
            [attr.data-disabled]="row.disabled ? '' : null"
            [attr.data-readonly]="row.readOnly ? '' : null"
          >
            <div class="settings-list-info">
              @if (row.isSwitch) {
                <label [attr.for]="row.inputId" class="settings-list-label">{{ row.label }}</label>
              } @else {
                <span class="settings-list-label">{{ row.label }}</span>
              }
              @if (row.description) {
                <span [id]="row.descriptionId" class="settings-list-item-description">{{ row.description }}</span>
              }
            </div>
            <div class="settings-list-trailing">
              @if (row.value) {
                <span [id]="row.valueId" class="settings-list-value">{{ row.value }}</span>
              }
              @if (row.isSwitch) {
                <span class="settings-list-switch">
                  <!-- The controller owns the live value. -->
                  <input
                    [id]="row.inputId"
                    type="checkbox"
                    role="switch"
                    class="settings-list-switch-input"
                    [attr.name]="row.name ?? null"
                    [value]="row.formValue"
                    [checked]="row.checked"
                    [disabled]="row.disabled"
                    [attr.aria-readonly]="row.readOnly ? 'true' : null"
                    [attr.aria-describedby]="row.describedBy ?? null"
                  />
                  <span class="settings-list-switch-track" aria-hidden="true"><span class="settings-list-switch-thumb"></span></span>
                </span>
              }
            </div>
          </li>
        }
      </ul>
    </section>
  `,
})
export class UmSettingsList {
  readonly items = input.required<readonly SettingsListItem[]>()
  readonly values = input<Readonly<Record<string, boolean>> | undefined>(undefined)
  readonly defaultValues = input<Readonly<Record<string, boolean>> | undefined>(undefined)
  readonly title = input<string | undefined>(undefined)
  /** Level of the title in the page outline. Defaults to 3. */
  readonly headingLevel = input<SettingsListOptions['headingLevel']>(undefined)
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
  private readonly id = `um-settings-${++nextSettingsListId}`
  private readonly rootEl = viewChild.required<ElementRef<HTMLElement>>('rootEl')
  private readonly version = signal(0)
  private state: SettingsListState | undefined
  private controller: SettingsListController | undefined

  protected readonly view = computed(() => {
    this.version()
    const options: SettingsListOptions = {
      items: this.items(),
      values: this.values(),
      defaultValues: this.defaultValues(),
      title: this.title(),
      headingLevel: this.headingLevel(),
      description: this.description(),
      ariaLabel: this.ariaLabel(),
      divided: this.divided(),
      variant: this.variant(),
      size: this.size(),
      disabled: this.disabled(),
      readOnly: this.readOnly(),
    }
    // Inputs are not readable in the constructor, so the state starts with the first render.
    this.state ??= new SettingsListState(this.id, options)
    this.state.sync(options)
    return this.state.view
  })

  constructor() {
    const destroyRef = inject(DestroyRef)
    afterRenderEffect(() => {
      this.view()
      this.controller?.update()
    })
    afterNextRender(() => {
      const controller = new SettingsListController(this.rootEl().nativeElement, this.state!, {
        handlers: () => ({
          onItemChange: (id, checked, values) => this.itemChange.emit({ id, checked, values }),
          onValuesChange: values => this.valuesChange.emit(values),
        }),
        render: () => this.version.update(version => version + 1),
      })
      this.controller = controller
      destroyRef.onDestroy(() => controller.dispose())
    })
  }
}
