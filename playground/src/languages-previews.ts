import {
  amountInWords,
  convertKeyboardLayout,
  formatPlural,
  pseudolocalize,
  sortUkrainian,
  transliterateUkrainian,
} from '@umstack/core'
import type { AmountInWordsCurrency, AmountInWordsLocale } from '@umstack/core'
import type { UmAutocomplete, UmNaturalDateInput } from '@umstack/web'
import { getContentLocale, setLocale } from './i18n'
import { naturalDateExample } from './natural-date-example'
import { grid, section, showcase } from './showcase'

/* ── NaturalDateInput (item 673) ──────────────── */

const dateEn = {
  form: 'Native form with live interpretation',
  quickPhrases: 'Try natural phrases (click to insert into the field above, then press Enter or Accept)',
  constraints: 'Minimum date and unavailable dates',
  constraintsDesc: 'Min 2026-12-26; 2026-12-28 is unavailable. Typing "вчора" or "2026-12-28" previews the date and disables Accept.',
  direction: 'Right-to-left container',
  variants: 'Variants',
  states: 'States',
  required: 'Required',
  error: 'With error',
  errorText: 'Choose a working day',
  disabled: 'Disabled',
  readOnly: 'Read only',
}

const dateUk: typeof dateEn = {
  form: 'Нативна форма з попереднім розпізнаванням',
  quickPhrases: 'Спробуйте фрази (натисніть, щоб вставити у поле вище, а потім натисніть Enter або «Прийняти»)',
  constraints: 'Мінімальна дата та недоступні дні',
  constraintsDesc: 'Мін. 2026-12-26; 2026-12-28 недоступна. Введення «вчора» або «2026-12-28» показує розпізнавання і блокує підтвердження.',
  direction: 'Контейнер справа наліво (RTL)',
  variants: 'Варіанти',
  states: 'Стани',
  required: 'Обов’язкове',
  error: 'З помилкою',
  errorText: 'Оберіть робочий день',
  disabled: 'Вимкнене',
  readOnly: 'Лише для читання',
}

export function naturalDateInputPreview(c: HTMLElement) {
  const text = getContentLocale() === 'uk' ? dateUk : dateEn
  const example = naturalDateExample()
  const phrases = ['завтра', 'вчора', '15 січня', 'tomorrow', 'in 3 days', 'через тиждень', '2026-01-15']
  const attr = (value: string) => value.replaceAll('"', '&quot;')
  const field = (label: string, attrs = '') =>
    `<um-natural-date-input label="${label}" locale="${example.locale}" reference-date="${example.referenceDate}" ${attrs}></um-natural-date-input>`

  c.innerHTML = showcase(
    section(text.form, `<form id="ndi-form" style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:26rem">
        ${field(example.label, `id="ndi-main" name="deadline" default-value="${example.defaultValue}" placeholder="${example.placeholder}" description="${attr(example.description)}" clearable required`)}
        <div style="display:flex;gap:0.375rem;flex-wrap:wrap" role="group" aria-label="${text.quickPhrases}">
          ${phrases.map(phrase => `<button type="button" class="ndi-phrase" data-phrase="${phrase}" style="padding:0.25rem 0.5rem;border:1px solid var(--um-default-300);border-radius:var(--um-radius-small);background:transparent;color:inherit;cursor:pointer;font:inherit;font-size:0.8125rem">${phrase}</button>`).join('')}
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <um-button type="submit" color="primary">${example.submit}</um-button>
          <um-button type="reset" variant="flat">${example.reset}</um-button>
        </div>
        <output aria-live="polite"></output>
      </form>`),
    section(text.constraints, `<div style="inline-size:100%;max-inline-size:26rem">
        ${field(text.constraints, `variant="bordered" min="2026-12-26" unavailable-dates='["2026-12-28"]' description="${attr(text.constraintsDesc)}" placeholder="вчора, 2026-12-28, завтра"`)}
      </div>`),
    section(text.direction, `<div dir="rtl" style="inline-size:100%;max-inline-size:26rem">
        ${field(example.label, `variant="bordered" default-value="2026-12-26" placeholder="${example.placeholder}" clearable`)}
      </div>`),
    section(text.variants, grid((['flat', 'bordered', 'faded', 'underlined'] as const)
      .map(variant => field(variant, `variant="${variant}" default-value="2026-12-26"`)).join(''))),
    section(text.states, grid([
      field(text.required, 'variant="bordered" required'),
      field(text.error, `variant="bordered" default-value="2026-12-26" error-message="${text.errorText}"`),
      field(text.disabled, 'variant="bordered" default-value="2026-12-26" disabled'),
      field(text.readOnly, 'variant="bordered" default-value="2026-12-26" readonly'),
    ].join(''))),
    section('Remix', '<div id="remix-natural-date-input-demo" style="inline-size:100%"></div>'),
  )

  for (const el of c.querySelectorAll<UmNaturalDateInput>('um-natural-date-input')) {
    el.labels = example.labels
  }

  const form = c.querySelector<HTMLFormElement>('#ndi-form')!
  const mainField = c.querySelector<UmNaturalDateInput>('#ndi-main')!
  const output = form.querySelector<HTMLOutputElement>('output')!
  output.textContent = example.describe(mainField.value)

  mainField.addEventListener('um-value-change', event => {
    output.textContent = example.describe((event as CustomEvent<{ value: string }>).detail.value)
  })
  form.addEventListener('submit', event => {
    event.preventDefault()
    output.textContent = example.describeSubmission(form)
  })
  form.addEventListener('reset', () => {
    queueMicrotask(() => { output.textContent = example.describe(mainField.value) })
  })
  for (const button of form.querySelectorAll<HTMLButtonElement>('.ndi-phrase')) {
    button.addEventListener('click', () => {
      const input = mainField.querySelector<HTMLInputElement>('.natural-date-input-field')
      if (!input) return
      input.focus()
      input.value = button.dataset.phrase ?? ''
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
  }

  let disposed = false
  let cleanupRemix: (() => void) | undefined
  void import('./remix-natural-date-input').then(({ mountRemixNaturalDateInput }) => {
    if (disposed) return
    const mount = c.querySelector<HTMLElement>('#remix-natural-date-input-demo')
    if (mount) cleanupRemix = mountRemixNaturalDateInput(mount)
  })
  return () => {
    disposed = true
    cleanupRemix?.()
  }
}

/* ── Language utilities lab (items 664-670) ───── */

const labEn = {
  searchTitle: 'Wrong keyboard layout & apostrophe search (664, 665)',
  searchHint: 'Try typing "ghbdsn" (finds "Привіт"), "руддщ" (finds "Hello"), or "камʼянець" / "кам\'янець" (finds "Кам’янець-Подільський").',
  searchLabel: 'Search Ukrainian & English items',
  layoutConverted: 'Converted layout:',
  sortTitle: 'Ukrainian alphabetical sorting with Ґ, Є, І, Ї (666)',
  sortNaive: 'Naive JS .sort()',
  sortCorrect: 'sortUkrainian()',
  pluralTitle: 'Plural forms built on Intl.PluralRules (667)',
  pluralCount: 'Count',
  amountTitle: 'Contract amount in words (668)',
  amountInput: 'Amount (exact string)',
  amountCurrency: 'Currency',
  amountLanguage: 'Language',
  amountMinor: 'Kopiyky and cents',
  amountMinorWords: 'in words',
  amountMinorDigits: 'in digits (00)',
  amountPrecisionHint: 'Try 0, 0.50, 1234.56, 2002, 1000000000, or 12.345 (refused for precision loss).',
  translitTitle: 'Official Ukrainian → Latin spelling — KMU No. 55 (669)',
  translitInput: 'Ukrainian name or place',
  pseudoTitle: 'Long-word pseudo-locale test language (670)',
  pseudoInput: 'Sample UI text',
  pseudoSwitchOn: 'Switch playground to Long test (Pseudo)',
  pseudoSwitchOff: 'Return playground to English',
}

const labUk: typeof labEn = {
  searchTitle: 'Пошук у хибній розкладці та з різними апострофами (664, 665)',
  searchHint: 'Спробуйте ввести «ghbdsn» (знайде «Привіт»), «руддщ» (знайде «Hello») або «камʼянець» / «кам\'янець» (знайде «Кам’янець-Подільський»).',
  searchLabel: 'Пошук українських та англійських назв',
  layoutConverted: 'Інша розкладка:',
  sortTitle: 'Українське сортування з Ґ, Є, І, Ї (666)',
  sortNaive: 'Звичайний JS .sort()',
  sortCorrect: 'sortUkrainian()',
  pluralTitle: 'Форми множини на основі Intl.PluralRules (667)',
  pluralCount: 'Кількість',
  amountTitle: 'Сума прописом для договорів (668)',
  amountInput: 'Сума (точний рядок)',
  amountCurrency: 'Валюта',
  amountLanguage: 'Мова',
  amountMinor: 'Копійки та центи',
  amountMinorWords: 'словами',
  amountMinorDigits: 'цифрами (00)',
  amountPrecisionHint: 'Спробуйте 0, 0.50, 1234.56, 2002, 1000000000 або 12.345 (відхиляється через втрату точності).',
  translitTitle: 'Офіційна транслітерація — постанова КМУ № 55 (669)',
  translitInput: 'Українське ім’я або назва',
  pseudoTitle: 'Тестова мова з дуже довгими словами (670)',
  pseudoInput: 'Зразок тексту інтерфейсу',
  pseudoSwitchOn: 'Увімкнути Long test (Pseudo) у майданчику',
  pseudoSwitchOff: 'Повернути українську у майданчику',
}

export function languagesPreview(c: HTMLElement) {
  const isUk = getContentLocale() === 'uk'
  const text = isUk ? labUk : labEn
  const sampleNames = [
    'Ярослав', 'Ґалаґан', 'Галина', 'Євген', 'Едуард',
    'Іван', 'Ирій', 'Їжакевич', 'Йосип', 'Кам’янець', 'Камінь', 'Андрій',
  ]
  const naiveSorted = [...sampleNames].sort()
  const ukSorted = sortUkrainian(sampleNames)
  const isPseudo = getContentLocale() === 'pseudo'

  c.innerHTML = showcase(
    section(text.searchTitle, `<div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem">
        <p style="margin:0;color:var(--um-foreground-600);font-size:0.875rem">${text.searchHint}</p>
        <um-autocomplete id="lang-autocomplete" label="${text.searchLabel}" placeholder="ghbdsn, руддщ, камʼянець…" variant="bordered"></um-autocomplete>
        <p id="lang-layout-preview" style="margin:0;font-size:0.875rem;font-family:ui-monospace,monospace"></p>
      </div>`),
    section(text.sortTitle, `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:1rem;inline-size:100%">
        <div>
          <h4 style="margin:0 0 0.5rem;font-size:0.875rem;color:var(--um-danger-700)">${text.sortNaive}</h4>
          <ol style="margin:0;padding-inline-start:1.25rem;font-size:0.875rem">${naiveSorted.map(n => `<li>${n}</li>`).join('')}</ol>
        </div>
        <div>
          <h4 style="margin:0 0 0.5rem;font-size:0.875rem;color:var(--um-success-700)">${text.sortCorrect}</h4>
          <ol style="margin:0;padding-inline-start:1.25rem;font-size:0.875rem">${ukSorted.map(n => `<li>${n}</li>`).join('')}</ol>
        </div>
      </div>`),
    section(text.pluralTitle, `<div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem">
        <label style="display:flex;align-items:center;gap:0.75rem;font-size:0.875rem">
          <span>${text.pluralCount}</span>
          <input id="lang-plural-count" type="number" value="2" step="any" style="inline-size:7rem;padding:0.375rem 0.5rem;border:1px solid var(--um-default-300);border-radius:var(--um-radius-small);background:transparent;color:inherit;font:inherit" />
        </label>
        <div id="lang-plural-out" style="display:grid;gap:0.375rem;font-size:0.875rem"></div>
      </div>`),
    section(text.amountTitle, `<div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem">
        <p style="margin:0;color:var(--um-foreground-600);font-size:0.875rem">${text.amountPrecisionHint}</p>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:end">
          <label style="display:grid;gap:0.25rem;font-size:0.875rem;flex:1 1 11rem">
            <span>${text.amountInput}</span>
            <input id="lang-amount-val" type="text" value="1234.56" style="padding:0.375rem 0.5rem;border:1px solid var(--um-default-300);border-radius:var(--um-radius-small);background:transparent;color:inherit;font:inherit" />
          </label>
          <select id="lang-amount-currency" aria-label="${text.amountCurrency}" style="padding:0.375rem 0.5rem;border:1px solid var(--um-default-300);border-radius:var(--um-radius-small);background:var(--um-content1);color:inherit;font:inherit">
            <option value="UAH">UAH</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
          <select id="lang-amount-locale" aria-label="${text.amountLanguage}" style="padding:0.375rem 0.5rem;border:1px solid var(--um-default-300);border-radius:var(--um-radius-small);background:var(--um-content1);color:inherit;font:inherit">
            <option value="uk" ${isUk ? 'selected' : ''}>Українська</option>
            <option value="en" ${isUk ? '' : 'selected'}>English</option>
          </select>
          <select id="lang-amount-minor" aria-label="${text.amountMinor}" style="padding:0.375rem 0.5rem;border:1px solid var(--um-default-300);border-radius:var(--um-radius-small);background:var(--um-content1);color:inherit;font:inherit">
            <option value="words">${text.amountMinorWords}</option>
            <option value="digits">${text.amountMinorDigits}</option>
          </select>
        </div>
        <div style="display:flex;gap:0.375rem;flex-wrap:wrap">
          ${['0', '0.50', '1.01', '2002', '1234.56', '1000000', '1000000000', '12.345'].map(preset =>
            `<button type="button" class="lang-amount-preset" data-amount="${preset}" style="padding:0.25rem 0.5rem;border:1px solid var(--um-default-300);border-radius:var(--um-radius-small);background:transparent;color:inherit;cursor:pointer;font:inherit;font-size:0.8125rem">${preset}</button>`,
          ).join('')}
        </div>
        <output id="lang-amount-out" aria-live="polite" style="padding:0.75rem;border-radius:var(--um-radius-medium);background:var(--um-content2);font-weight:500"></output>
      </div>`),
    section(text.translitTitle, `<div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem">
        <label style="display:grid;gap:0.25rem;font-size:0.875rem">
          <span>${text.translitInput}</span>
          <input id="lang-translit-in" type="text" value="Згорани, Єнакієве, Їжакевич, Знам’янка, Шевченко" style="padding:0.375rem 0.5rem;border:1px solid var(--um-default-300);border-radius:var(--um-radius-small);background:transparent;color:inherit;font:inherit" />
        </label>
        <output id="lang-translit-out" aria-live="polite" style="padding:0.75rem;border-radius:var(--um-radius-medium);background:var(--um-content2);font-family:ui-monospace,monospace"></output>
      </div>`),
    section(text.pseudoTitle, `<div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:36rem">
        <label style="display:grid;gap:0.25rem;font-size:0.875rem">
          <span>${text.pseudoInput}</span>
          <input id="lang-pseudo-in" type="text" value="Save {count} changes" style="padding:0.375rem 0.5rem;border:1px solid var(--um-default-300);border-radius:var(--um-radius-small);background:transparent;color:inherit;font:inherit" />
        </label>
        <output id="lang-pseudo-out" aria-live="polite" style="padding:0.75rem;border-radius:var(--um-radius-medium);background:var(--um-content2);overflow-wrap:anywhere"></output>
        <div>
          <um-button id="lang-pseudo-toggle" color="${isPseudo ? 'default' : 'primary'}">${isPseudo ? text.pseudoSwitchOff : text.pseudoSwitchOn}</um-button>
        </div>
      </div>`),
  )

  // 664-665 Autocomplete + live layout preview
  const ac = c.querySelector<UmAutocomplete>('#lang-autocomplete')!
  ac.items = [
    { value: 'hi', label: 'Привіт' },
    { value: 'hello', label: 'Hello' },
    { value: 'kp', label: 'Кам’янець-Подільський' },
    { value: 'kyiv', label: 'Київ' },
    { value: 'yevhen', label: 'Євген Ґалаґан' },
    { value: 'button', label: 'Button' },
  ]
  const layoutOut = c.querySelector<HTMLElement>('#lang-layout-preview')!
  const updateLayout = (query: string) => {
    layoutOut.textContent = query ? `${text.layoutConverted} "${convertKeyboardLayout(query)}"` : ''
  }
  ac.addEventListener('um-input-change', event => {
    updateLayout((event as CustomEvent<{ value: string }>).detail.value)
  })

  // 667 Plural lab
  const pluralInput = c.querySelector<HTMLInputElement>('#lang-plural-count')!
  const pluralOut = c.querySelector<HTMLElement>('#lang-plural-out')!
  const renderPlurals = () => {
    const count = Number(pluralInput.value) || 0
    const rows = [
      `uk: ${formatPlural(count, { one: 'файл', few: 'файли', many: 'файлів', other: 'файла' }, { locale: 'uk' })}`,
      `uk (zero): ${formatPlural(count, { zero: 'Немає файлів', one: 'файл', few: 'файли', many: 'файлів', other: 'файла' }, { locale: 'uk' })}`,
      `en: ${formatPlural(count, { one: 'file', other: 'files' }, { locale: 'en' })}`,
      `pl: ${formatPlural(count, { one: 'plik', few: 'pliki', many: 'plików', other: 'pliku' }, { locale: 'pl' })}`,
      `de: ${formatPlural(count, { one: 'Datei', other: 'Dateien' }, { locale: 'de' })}`,
    ]
    pluralOut.innerHTML = rows.map(row => `<div><code>${row}</code></div>`).join('')
  }
  pluralInput.addEventListener('input', renderPlurals)
  renderPlurals()

  // 668 Amount in words lab
  const amountVal = c.querySelector<HTMLInputElement>('#lang-amount-val')!
  const amountCur = c.querySelector<HTMLSelectElement>('#lang-amount-currency')!
  const amountLoc = c.querySelector<HTMLSelectElement>('#lang-amount-locale')!
  const amountMin = c.querySelector<HTMLSelectElement>('#lang-amount-minor')!
  const amountOut = c.querySelector<HTMLOutputElement>('#lang-amount-out')!
  const renderAmount = () => {
    try {
      amountOut.style.color = ''
      amountOut.textContent = amountInWords(amountVal.value, {
        currency: amountCur.value as AmountInWordsCurrency,
        locale: amountLoc.value as AmountInWordsLocale,
        minorFormat: amountMin.value as 'words' | 'digits',
        capitalize: true,
      })
    } catch (error) {
      amountOut.style.color = 'var(--um-danger-700)'
      amountOut.textContent = error instanceof Error ? error.message : String(error)
    }
  }
  for (const control of [amountVal, amountCur, amountLoc, amountMin]) {
    control.addEventListener('input', renderAmount)
    control.addEventListener('change', renderAmount)
  }
  for (const preset of c.querySelectorAll<HTMLButtonElement>('.lang-amount-preset')) {
    preset.addEventListener('click', () => {
      amountVal.value = preset.dataset.amount ?? '0'
      renderAmount()
    })
  }
  renderAmount()

  // 669 Transliteration lab
  const translitIn = c.querySelector<HTMLInputElement>('#lang-translit-in')!
  const translitOut = c.querySelector<HTMLOutputElement>('#lang-translit-out')!
  const renderTranslit = () => { translitOut.textContent = transliterateUkrainian(translitIn.value) }
  translitIn.addEventListener('input', renderTranslit)
  renderTranslit()

  // 670 Pseudo-locale lab
  const pseudoIn = c.querySelector<HTMLInputElement>('#lang-pseudo-in')!
  const pseudoOut = c.querySelector<HTMLOutputElement>('#lang-pseudo-out')!
  const renderPseudo = () => { pseudoOut.textContent = pseudolocalize(pseudoIn.value) }
  pseudoIn.addEventListener('input', renderPseudo)
  renderPseudo()

  c.querySelector('#lang-pseudo-toggle')?.addEventListener('click', () => {
    setLocale(getContentLocale() === 'pseudo' ? (isUk ? 'uk' : 'en') : 'pseudo')
  })
}
