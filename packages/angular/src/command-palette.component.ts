import '@umstack/core/css/modal'
import '@umstack/core/css/spinner'
import '@umstack/core/css/kbd'
import '@umstack/core/css/command-palette'
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core'
import type { ElementRef } from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import { CommandPaletteController, CommandPaletteState, xIcon } from '@umstack/core'
import type { CommandItem, CommandPaletteOptions, CommandPalettePage } from '@umstack/core'
import { injectI18n } from './i18n.js'

export type { CommandItem }

let nextCommandPaletteId = 0

/** Provide `<ng-template #icon let-item>` as content to replace the icon drawn from `item.icon`. */
@Component({
  selector: 'um-command-palette',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <dialog
      #dialogEl
      class="modal command-palette"
      [attr.dir]="i18n().hasProvider ? i18n().direction : null"
      data-size="xl"
      data-radius="lg"
      data-placement="top"
      data-shadow="lg"
      data-backdrop="opaque"
      data-scroll-behavior="inside"
      [attr.data-disable-animation]="disableAnimation() ? '' : null"
    >
      <div class="command-palette-header">
        <svg class="command-palette-search-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5" />
        </svg>
        <input
          #inputEl
          class="command-palette-input"
          type="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          enterkeyhint="go"
          role="combobox"
          aria-autocomplete="list"
          aria-haspopup="listbox"
          [attr.aria-label]="view().label"
          [attr.aria-controls]="view().listId"
          [attr.aria-expanded]="view().total > 0"
          [attr.aria-activedescendant]="view().active?.id ?? null"
          [attr.aria-keyshortcuts]="view().favoriteShortcut ?? null"
          [attr.placeholder]="view().placeholder"
        />
        @if (view().loading) {
          <span class="spinner" data-size="sm" aria-hidden="true"></span>
        }
        <button type="button" class="command-palette-close" [attr.aria-label]="view().closeLabel" data-dialog-close>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path [attr.d]="xIcon" />
          </svg>
        </button>
      </div>
      @if (view().pages.length) {
        <div class="command-palette-pages">
          <button type="button" class="command-palette-back" data-command-back>{{ view().backLabel }}</button>
          @for (page of view().pages; track page.value; let idx = $index) {
            <span aria-hidden="true">/</span>
            @if (idx < view().pages.length - 1) {
              <button type="button" class="command-palette-crumb" [attr.data-command-crumb]="idx + 1">{{ page.title }}</button>
            } @else {
              <span class="command-palette-page-current">{{ page.title }}</span>
            }
          }
        </div>
      }
      <div
        #listEl
        class="command-palette-list"
        role="listbox"
        [attr.id]="view().listId"
        [attr.aria-label]="view().label"
        [attr.aria-busy]="view().loading"
        [hidden]="!view().total"
      >
        @for (group of view().groups; track group.section) {
          <div class="command-palette-group" [attr.role]="group.section ? 'group' : null" [attr.aria-label]="group.section || null">
            @if (group.section) {
              <div class="command-palette-heading" aria-hidden="true">{{ group.section }}</div>
            }
            @for (entry of group.entries; track entry.id) {
              <div
                class="command-palette-item"
                role="option"
                [attr.id]="entry.id"
                [attr.aria-describedby]="entry.descriptionId ?? null"
                [attr.aria-keyshortcuts]="entry.ariaKeyShortcuts ?? null"
                [attr.aria-selected]="entry.active"
                [attr.aria-disabled]="entry.disabled"
                [attr.data-active]="entry.active ? 'true' : null"
                [attr.data-disabled]="entry.disabled ? 'true' : null"
              >
                @if (iconTemplate(); as template) {
                  <span class="command-palette-icon" aria-hidden="true">
                    <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="{ $implicit: entry.item }" />
                  </span>
                } @else if (entry.item.icon) {
                  <span class="command-palette-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path [attr.d]="entry.item.icon" />
                    </svg>
                  </span>
                }
                <span class="command-palette-content">
                  <span class="command-palette-label">{{ entry.item.label }}</span>
                  @if (entry.descriptionId) {
                    <span [attr.id]="entry.descriptionId" class="command-palette-description" aria-hidden="true">{{ entry.item.description }}</span>
                  }
                </span>
                @if (entry.shortcutKeys.length) {
                  <span class="command-palette-shortcut" aria-hidden="true">
                    @for (key of entry.shortcutKeys; track key) {<kbd class="kbd" data-size="sm">{{ key }}</kbd>}
                  </span>
                }
                @if (entry.favoriteLabel) {
                  <button
                    type="button"
                    class="command-palette-favorite"
                    tabindex="-1"
                    aria-hidden="true"
                    [attr.data-command-favorite]="entry.item.value"
                    [attr.data-favorite]="entry.favorite ? 'true' : null"
                    [attr.title]="entry.favoriteLabel"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" [attr.fill]="entry.favorite ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z" />
                    </svg>
                  </button>
                }
                @if (entry.hasChildren) {
                  <span class="command-palette-chevron" aria-hidden="true">
                    <svg class="um-mirror-rtl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </span>
                }
              </div>
            }
          </div>
        }
      </div>
      <div class="command-palette-empty" aria-hidden="true" [hidden]="view().total > 0">{{ view().status }}</div>
      <span class="command-palette-status" role="status">{{ view().announcement }}</span>
    </dialog>
  `,
})
export class UmCommandPalette {
  readonly items = input<readonly CommandItem[]>([])
  /** Omit to let the palette own its open state. Use `[(open)]` to share it. */
  readonly open = input<boolean | undefined>(undefined)
  readonly defaultOpen = input(false)
  readonly hotkey = input<string | undefined>(undefined)
  readonly defaultQuery = input<string | undefined>(undefined)
  readonly filter = input<CommandPaletteOptions['filter']>(undefined)
  readonly locale = input<string | undefined>(undefined)
  readonly loading = input<boolean | undefined>(false)
  readonly closeOnSelect = input<boolean | undefined>(true)
  readonly label = input<string | undefined>(undefined)
  readonly placeholder = input<string | undefined>(undefined)
  readonly emptyContent = input<string | undefined>(undefined)
  readonly loadingContent = input<string | undefined>(undefined)
  readonly closeLabel = input<string | undefined>(undefined)
  readonly backLabel = input<string | undefined>(undefined)
  readonly showRecent = input<boolean | undefined>(false)
  readonly maxRecent = input<number | undefined>(undefined)
  readonly recentValues = input<readonly string[] | undefined>(undefined)
  readonly defaultRecentValues = input<readonly string[] | undefined>(undefined)
  readonly allowFavorites = input<boolean | undefined>(false)
  readonly favoriteValues = input<readonly string[] | undefined>(undefined)
  readonly defaultFavoriteValues = input<readonly string[] | undefined>(undefined)
  readonly recentSectionLabel = input<string | undefined>(undefined)
  readonly favoriteSectionLabel = input<string | undefined>(undefined)
  readonly favoriteAddLabel = input<CommandPaletteOptions['favoriteAddLabel']>(undefined)
  readonly favoriteRemoveLabel = input<CommandPaletteOptions['favoriteRemoveLabel']>(undefined)
  readonly formatFavorite = input<CommandPaletteOptions['formatFavorite']>(undefined)
  readonly storageKey = input<string | undefined>(undefined)
  readonly formatResults = input<CommandPaletteOptions['formatResults']>(undefined)
  readonly disableAnimation = input<boolean | undefined>(false)

  readonly openChange = output<boolean>()
  readonly queryChange = output<string>()
  readonly pageChange = output<readonly CommandPalettePage[]>()
  readonly recentChange = output<string[]>()
  readonly favoriteChange = output<string[]>()
  readonly action = output<{ value: string; item: CommandItem }>()

  protected readonly xIcon = xIcon
  protected readonly i18n = injectI18n()
  protected readonly iconTemplate = contentChild<string, TemplateRef<{ $implicit: CommandItem }>>('icon', { read: TemplateRef })

  private readonly dialogEl = viewChild.required<ElementRef<HTMLDialogElement>>('dialogEl')
  private readonly inputEl = viewChild.required<ElementRef<HTMLInputElement>>('inputEl')
  private readonly listEl = viewChild.required<ElementRef<HTMLElement>>('listEl')

  private readonly version = signal(0)
  private readonly id = `um-command-palette-${++nextCommandPaletteId}`
  private state: CommandPaletteState | undefined

  private readonly current = computed(() => {
    this.version()
    // Inputs are first available here, after construction.
    this.state ??= new CommandPaletteState(this.id, untracked(this.defaultOpen))
    const options: CommandPaletteOptions = {
      items: this.items(),
      open: this.open(),
      hotkey: this.hotkey(),
      defaultQuery: this.defaultQuery(),
      filter: this.filter(),
      locale: this.locale() ?? this.i18n().locale,
      i18n: this.i18n(),
      loading: this.loading(),
      closeOnSelect: this.closeOnSelect(),
      label: this.label(),
      placeholder: this.placeholder(),
      emptyContent: this.emptyContent(),
      loadingContent: this.loadingContent(),
      closeLabel: this.closeLabel(),
      backLabel: this.backLabel(),
      showRecent: this.showRecent(),
      maxRecent: this.maxRecent(),
      recentValues: this.recentValues(),
      defaultRecentValues: this.defaultRecentValues(),
      allowFavorites: this.allowFavorites(),
      favoriteValues: this.favoriteValues(),
      defaultFavoriteValues: this.defaultFavoriteValues(),
      recentSectionLabel: this.recentSectionLabel(),
      favoriteSectionLabel: this.favoriteSectionLabel(),
      favoriteAddLabel: this.favoriteAddLabel(),
      favoriteRemoveLabel: this.favoriteRemoveLabel(),
      formatFavorite: this.formatFavorite(),
      storageKey: this.storageKey(),
      formatResults: this.formatResults(),
      onOpenChange: open => this.openChange.emit(open),
      onQueryChange: query => this.queryChange.emit(query),
      onPageChange: pages => this.pageChange.emit(pages),
      onRecentChange: values => this.recentChange.emit(values),
      onFavoriteChange: values => this.favoriteChange.emit(values),
      onAction: (value, item) => this.action.emit({ value, item }),
    }
    return { options, state: this.state, view: this.state.view(options) }
  })
  protected readonly view = computed(() => this.current().view)

  constructor() {
    const lifecycle = new AbortController()
    let controller: CommandPaletteController | undefined
    inject(DestroyRef).onDestroy(() => lifecycle.abort())
    afterRenderEffect({
      mixedReadWrite: () => {
        const { options, state } = this.current()
        const elements = { dialog: this.dialogEl().nativeElement, input: this.inputEl().nativeElement, list: this.listEl().nativeElement }
        untracked(() => {
          if (!controller) {
            controller = new CommandPaletteController(state, elements, () => this.version.update(value => value + 1))
            controller.connect(lifecycle.signal)
          }
          controller.commit(options)
        })
      },
    })
  }
}
