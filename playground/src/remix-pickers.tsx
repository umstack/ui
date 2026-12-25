import { createRoot } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { ukrainianTimeZoneCities } from '@umstack/core/time-zone-cities-uk'
import { CountryPicker } from '@umstack/remix/country-picker'
import { CurrencyPicker } from '@umstack/remix/currency-picker'
import { EmojiPicker } from '@umstack/remix/emoji-picker'
import { FilterBuilder, formatFilterSummary } from '@umstack/remix/filter-builder'
import { LanguagePicker } from '@umstack/remix/language-picker'
import { MentionField } from '@umstack/remix/mention-field'
import { TimeZonePicker } from '@umstack/remix/time-zone-picker'
import { defaultFilterGroup, pickerLocales } from './catalog-example-data'
import { getContentLocale } from './i18n'
import { pickerTexts } from './pickers-example-data'

type PickerRemixKind = 'mention-field' | 'filter-builder' | 'country-picker' | 'language-picker' | 'time-zone-picker' | 'currency-picker' | 'emoji-picker'

function RemixPickerDemo(handle: Handle<{ kind: PickerRemixKind }>) {
  const t = pickerLocales[getContentLocale()]
  const texts = pickerTexts[getContentLocale()]
  const valueLabel = t.locale === 'uk' ? 'Значення' : 'Value'
  let text = t.locale === 'uk' ? 'Перевірте разом з @olena.koval' : 'Review with @olena.koval'
  let country = 'UA'
  let language = 'uk'
  let timeZone = 'Europe/Kyiv'
  let currency = 'UAH'
  let emoji = '🎉'
  let filter = defaultFilterGroup
  const update = () => { void handle.update() }

  return () => {
    const { kind } = handle.props
    if (kind === 'mention-field') {
      return (
        <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '26rem' }}>
          <MentionField label={`Remix: ${t.mentionLabel}`} items={texts.people} labels={texts.mention} value={text} locale={t.locale} onValueChange={next => { text = next; update() }} />
          <output>{text || '—'}</output>
        </div>
      )
    }
    if (kind === 'filter-builder') {
      return (
        <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '40rem' }}>
          <FilterBuilder label={`Remix: ${t.filterLabel}`} fields={texts.fields} labels={texts.filter} value={filter} onValueChange={next => { filter = next; update() }} />
          <output>{formatFilterSummary(filter, texts.fields, texts.summary) || '—'}</output>
        </div>
      )
    }
    if (kind === 'country-picker') {
      return (
        <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}>
          <CountryPicker label={`Remix: ${t.countryLabel}`} locale={t.locale} labels={texts.country} preferred={['UA', 'PL', 'DE']} value={country} clearable onValueChange={next => { country = next; update() }} />
          <output>{valueLabel}: {country || '—'}</output>
        </div>
      )
    }
    if (kind === 'language-picker') {
      return (
        <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}>
          <LanguagePicker label={`Remix: ${t.languageLabel}`} locale={t.locale} labels={texts.language} preferred={['uk', 'en', 'pl']} value={language} clearable onValueChange={next => { language = next; update() }} />
          <output>{valueLabel}: {language || '—'}</output>
        </div>
      )
    }
    if (kind === 'time-zone-picker') {
      return (
        <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '24rem' }}>
          <TimeZonePicker label={`Remix: ${t.timeZoneLabel}`} locale={t.locale} labels={texts.timeZone} cityNames={t.locale === 'uk' ? ukrainianTimeZoneCities : undefined} preferred={['Europe/Kyiv', 'UTC']} value={timeZone} clearable onValueChange={next => { timeZone = next; update() }} />
          <output>{valueLabel}: {timeZone || '—'}</output>
        </div>
      )
    }
    if (kind === 'currency-picker') {
      return (
        <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}>
          <CurrencyPicker label={`Remix: ${t.currencyLabel}`} locale={t.locale} labels={texts.currency} preferred={['UAH', 'USD', 'EUR']} value={currency} clearable onValueChange={next => { currency = next; update() }} />
          <output>{valueLabel}: {currency || '—'}</output>
        </div>
      )
    }
    return (
      <div style={{ display: 'grid', gap: '0.75rem', maxInlineSize: '22rem' }}>
        <EmojiPicker label={`Remix: ${t.emojiLabel}`} locale={t.locale} labels={texts.emoji} value={emoji} clearable onValueChange={next => { emoji = next; update() }} />
        <output>{valueLabel}: {emoji || '—'}</output>
      </div>
    )
  }
}

export function mountRemixPicker(container: HTMLElement, kind: PickerRemixKind): () => void {
  const root = createRoot(container)
  root.render(<RemixPickerDemo kind={kind} />)
  root.flush()
  return () => root.dispose()
}
