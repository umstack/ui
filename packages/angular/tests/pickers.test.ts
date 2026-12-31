import '@angular/compiler'
import { Component, createComponent, provideZonelessChangeDetection, signal } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import type { EmojiSkinTone, FilterGroup, MentionItem, MentionMatch } from '@umstack/core'
import { countryPickerContract } from '../../core/test-support/country-picker-contract.js'
import type { CountryPickerContractProps } from '../../core/test-support/country-picker-contract.js'
import { currencyPickerContract } from '../../core/test-support/currency-picker-contract.js'
import type { CurrencyPickerContractProps } from '../../core/test-support/currency-picker-contract.js'
import { emojiPickerContract } from '../../core/test-support/emoji-picker-contract.js'
import type { EmojiPickerContractProps } from '../../core/test-support/emoji-picker-contract.js'
import { filterBuilderContract } from '../../core/test-support/filter-builder-contract.js'
import type { FilterBuilderContractProps } from '../../core/test-support/filter-builder-contract.js'
import { languagePickerContract } from '../../core/test-support/language-picker-contract.js'
import type { LanguagePickerContractProps } from '../../core/test-support/language-picker-contract.js'
import { mentionFieldContract } from '../../core/test-support/mention-field-contract.js'
import type { MentionFieldContractProps } from '../../core/test-support/mention-field-contract.js'
import { timeZonePickerContract } from '../../core/test-support/time-zone-picker-contract.js'
import type { TimeZonePickerContractProps } from '../../core/test-support/time-zone-picker-contract.js'
import { UmCountryPicker } from '../dist/country-picker.js'
import { UmCurrencyPicker } from '../dist/currency-picker.js'
import { UmEmojiPicker } from '../dist/emoji-picker.js'
import { UmFilterBuilder } from '../dist/filter-builder.js'
import { UmLanguagePicker } from '../dist/language-picker.js'
import { UmMentionField } from '../dist/mention-field.js'
import { UmTimeZonePicker } from '../dist/time-zone-picker.js'

type Kind = 'country' | 'language' | 'timeZone' | 'currency' | 'mention' | 'filter' | 'emoji'

class PickersHost {
  readonly kind = signal<Kind>('country')
  readonly country = signal<CountryPickerContractProps>({})
  readonly language = signal<LanguagePickerContractProps>({})
  readonly timeZone = signal<TimeZonePickerContractProps>({})
  readonly currency = signal<CurrencyPickerContractProps>({})
  readonly mention = signal<MentionFieldContractProps>({})
  readonly filter = signal<FilterBuilderContractProps>({ fields: [] })
  readonly emoji = signal<EmojiPickerContractProps>({})

  private pendingMentionValue: string | undefined

  onCountryValue(value: string): void { this.country().onValueChange?.(value) }
  onLanguageValue(value: string): void { this.language().onValueChange?.(value) }
  onTimeZoneValue(value: string): void { this.timeZone().onValueChange?.(value) }
  onCurrencyValue(value: string): void { this.currency().onValueChange?.(value) }
  onMentionValue(value: string): void { this.pendingMentionValue = value }
  onMentions(mentions: MentionMatch[]): void {
    this.mention().onValueChange?.(this.pendingMentionValue ?? '', mentions)
  }
  onMentionSelect(item: MentionItem): void { this.mention().onSelect?.(item) }
  onFilterValue(group: FilterGroup): void { this.filter().onValueChange?.(group) }
  onEmojiValue(value: string): void { this.emoji().onValueChange?.(value) }
  onEmojiRecent(recent: string[]): void { this.emoji().onRecentChange?.(recent) }
  onEmojiTone(tone: EmojiSkinTone): void { this.emoji().onSkinToneChange?.(tone) }
}

Component({
  standalone: true,
  imports: [UmCountryPicker, UmLanguagePicker, UmTimeZonePicker, UmCurrencyPicker, UmMentionField, UmFilterBuilder, UmEmojiPicker],
  template: `
    <form>
      @switch (kind()) {
        @case ('country') {
          <um-country-picker
            [value]="country().value" [defaultValue]="country().defaultValue" [countries]="country().countries"
            [preferred]="country().preferred" [locale]="country().locale" [clearable]="country().clearable"
            [required]="country().required" [disabled]="country().disabled" [readOnly]="country().readOnly"
            [name]="country().name" [label]="country().label" [placeholder]="country().placeholder"
            [description]="country().description" [errorMessage]="country().errorMessage"
            [validationBehavior]="country().validationBehavior" [labels]="country().labels"
            (valueChange)="onCountryValue($event)"
          />
        }
        @case ('language') {
          <um-language-picker
            [value]="language().value" [defaultValue]="language().defaultValue" [languages]="language().languages"
            [preferred]="language().preferred" [locale]="language().locale" [clearable]="language().clearable"
            [required]="language().required" [disabled]="language().disabled" [readOnly]="language().readOnly"
            [name]="language().name" [label]="language().label" [placeholder]="language().placeholder"
            [description]="language().description" [errorMessage]="language().errorMessage"
            [validationBehavior]="language().validationBehavior" [labels]="language().labels"
            (valueChange)="onLanguageValue($event)"
          />
        }
        @case ('timeZone') {
          <um-time-zone-picker
            [value]="timeZone().value" [defaultValue]="timeZone().defaultValue" [timeZones]="timeZone().timeZones"
            [preferred]="timeZone().preferred" [now]="timeZone().now" [hour12]="timeZone().hour12"
            [locale]="timeZone().locale" [clearable]="timeZone().clearable" [required]="timeZone().required"
            [disabled]="timeZone().disabled" [readOnly]="timeZone().readOnly" [name]="timeZone().name"
            [label]="timeZone().label" [placeholder]="timeZone().placeholder" [description]="timeZone().description"
            [errorMessage]="timeZone().errorMessage" [validationBehavior]="timeZone().validationBehavior"
            [labels]="timeZone().labels" (valueChange)="onTimeZoneValue($event)"
          />
        }
        @case ('currency') {
          <um-currency-picker
            [value]="currency().value" [defaultValue]="currency().defaultValue" [currencies]="currency().currencies"
            [preferred]="currency().preferred" [locale]="currency().locale" [clearable]="currency().clearable"
            [required]="currency().required" [disabled]="currency().disabled" [readOnly]="currency().readOnly"
            [name]="currency().name" [label]="currency().label" [placeholder]="currency().placeholder"
            [description]="currency().description" [errorMessage]="currency().errorMessage"
            [validationBehavior]="currency().validationBehavior" [labels]="currency().labels"
            (valueChange)="onCurrencyValue($event)"
          />
        }
        @case ('mention') {
          <um-mention-field
            [value]="mention().value" [defaultValue]="mention().defaultValue" [items]="mention().items" [loadItems]="mention().loadItems"
            [trigger]="mention().trigger" [locale]="mention().locale" [required]="mention().required"
            [disabled]="mention().disabled" [readOnly]="mention().readOnly" [name]="mention().name"
            [mentionsName]="mention().mentionsName" [label]="mention().label" [placeholder]="mention().placeholder"
            [description]="mention().description" [errorMessage]="mention().errorMessage"
            [validationBehavior]="mention().validationBehavior" [labels]="mention().labels"
            (valueChange)="onMentionValue($event)" (mentionsChange)="onMentions($event)" (mentionSelect)="onMentionSelect($event)"
          />
        }
        @case ('filter') {
          <um-filter-builder
            [fields]="filter().fields" [value]="filter().value" [defaultValue]="filter().defaultValue"
            [maxDepth]="filter().maxDepth" [allowGroups]="filter().allowGroups" [required]="filter().required"
            [disabled]="filter().disabled" [readOnly]="filter().readOnly" [name]="filter().name"
            [label]="filter().label" [description]="filter().description" [errorMessage]="filter().errorMessage"
            [validationBehavior]="filter().validationBehavior" [labels]="filter().labels"
            (valueChange)="onFilterValue($event)"
          />
        }
        @case ('emoji') {
          <um-emoji-picker
            [value]="emoji().value" [defaultValue]="emoji().defaultValue" [inline]="emoji().inline"
            [recent]="emoji().recent" [recentStorageKey]="emoji().recentStorageKey" [skinTone]="emoji().skinTone" [columns]="emoji().columns"
            [locale]="emoji().locale" [clearable]="emoji().clearable" [required]="emoji().required"
            [disabled]="emoji().disabled" [readOnly]="emoji().readOnly" [name]="emoji().name"
            [label]="emoji().label" [placeholder]="emoji().placeholder" [description]="emoji().description"
            [errorMessage]="emoji().errorMessage" [validationBehavior]="emoji().validationBehavior"
            [labels]="emoji().labels" (valueChange)="onEmojiValue($event)" (recentChange)="onEmojiRecent($event)"
            (skinToneChange)="onEmojiTone($event)"
          />
        }
      }
    </form>
  `,
})(PickersHost)

function mountAngular<TProps>(kind: Kind) {
  return async (host: HTMLElement, initial: TProps) => {
    const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
    const ref = createComponent(PickersHost, { environmentInjector: app.injector, hostElement: host })
    const setProps = (next: TProps) => {
      ref.instance.kind.set(kind)
      ;(ref.instance[kind] as unknown as { set: (v: TProps) => void }).set(next)
    }
    setProps(initial)
    app.attachView(ref.hostView)
    const flush = async () => {
      app.tick()
      await Promise.resolve()
      app.tick()
    }
    await flush()
    return {
      async update(next: TProps) {
        setProps(next)
        await flush()
      },
      flush,
      destroy() {
        ref.destroy()
        app.destroy()
      },
    }
  }
}

countryPickerContract('Angular', mountAngular('country'))
languagePickerContract('Angular', mountAngular('language'))
timeZonePickerContract('Angular', mountAngular('timeZone'))
currencyPickerContract('Angular', mountAngular('currency'))
mentionFieldContract('Angular', mountAngular('mention'))
filterBuilderContract('Angular', mountAngular('filter'))
emojiPickerContract('Angular', mountAngular('emoji'))
