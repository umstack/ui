import type { UmCountUp, UmCountdown, UmErrorPage, UmReactionBar, UmRelativeTime, UmSettingsList, UmWatermark } from '@umstack/web'
import { getLocale } from './i18n'
import { section, showcase } from './showcase'
import {
  availableReactionOptions,
  availableReactionOptionsUk,
  fixedRelativeTargets,
  sampleReactions,
  sampleReactionsUk,
  sampleSettingsItems,
  sampleSettingsItemsUk,
  ukErrorLabels,
  ukReactionLabels,
} from './small-display-example-data'
import type { SmallDisplayDemoKind } from './remix-small-display'

function mountRemixSection(container: HTMLElement, id: string, kind: SmallDisplayDemoKind): () => void {
  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-small-display').then(({ mountRemixSmallDisplay }) => {
    const target = container.querySelector<HTMLElement>(`#${id}`)
    if (!disposed && target) dispose = mountRemixSmallDisplay(target, kind)
  })
  return () => {
    disposed = true
    dispose?.()
  }
}

export function relativeTimePreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  const targets = fixedRelativeTargets()
  c.innerHTML = showcase(
    section(uk ? 'Відносний час із точною датою при фокусі' : 'Relative time with exact date on focus', `
      <div style="display:flex;flex-wrap:wrap;gap:1.5rem;align-items:center">
        <span>${uk ? 'Оновлено:' : 'Updated:'} <um-relative-time id="rt-past" locale="${uk ? 'uk' : 'en'}"></um-relative-time></span>
        <span>${uk ? 'Раніше:' : 'Earlier:'} <um-relative-time id="rt-hours" locale="${uk ? 'uk' : 'en'}"></um-relative-time></span>
        <span>${uk ? 'Дедлайн:' : 'Deadline:'} <um-relative-time id="rt-future" locale="${uk ? 'uk' : 'en'}"></um-relative-time></span>
      </div>`),
    section(uk ? 'Українська локаль та інший часовий пояс (Kyiv)' : 'Ukrainian locale and explicit time zone', `
      <div style="display:flex;flex-wrap:wrap;gap:1.5rem;align-items:center">
        <um-relative-time id="rt-uk" locale="uk" numeric="always" time-zone="Europe/Kyiv"></um-relative-time>
        <um-relative-time id="rt-short" locale="en" style-format="short" time-zone="UTC"></um-relative-time>
      </div>`),
    section('Remix', '<div id="remix-relative-time" style="inline-size:100%"></div>'),
  )
  c.querySelector<UmRelativeTime>('#rt-past')!.value = targets.fiveMinutesAgo
  c.querySelector<UmRelativeTime>('#rt-hours')!.value = targets.twoHoursAgo
  c.querySelector<UmRelativeTime>('#rt-future')!.value = targets.inThreeDays
  c.querySelector<UmRelativeTime>('#rt-uk')!.value = targets.fiveMinutesAgo
  c.querySelector<UmRelativeTime>('#rt-short')!.value = targets.twoHoursAgo
  return mountRemixSection(c, 'remix-relative-time', 'relative-time')
}

export function countdownPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  const targets = fixedRelativeTargets()
  c.innerHTML = showcase(
    section(uk ? 'Зворотний відлік до дедлайну (картки та компактний)' : 'Deadline countdown (cards & compact)', `
      <div style="display:grid;gap:1rem">
        <um-countdown id="cd-cards" variant="cards" locale="${uk ? 'uk' : 'en'}"></um-countdown>
        <div style="display:flex;flex-wrap:wrap;gap:1.5rem;align-items:center">
          <um-countdown id="cd-default" locale="${uk ? 'uk' : 'en'}"></um-countdown>
          <um-countdown id="cd-urgent" variant="compact" urgent-threshold-ms="60000" locale="${uk ? 'uk' : 'en'}"></um-countdown>
        </div>
      </div>`),
    section('Remix', '<div id="remix-countdown" style="inline-size:100%"></div>'),
  )
  const cards = c.querySelector<UmCountdown>('#cd-cards')!
  cards.target = targets.deadlineSoon
  if (uk) {
    // The unit words and their plural forms come from the browser.
    cards.labels = { ariaLabel: 'До здачі роботи', completed: 'Час вичерпано' }
  }
  c.querySelector<UmCountdown>('#cd-default')!.target = targets.deadlineSoon
  c.querySelector<UmCountdown>('#cd-urgent')!.target = targets.deadlineUrgent
  return mountRemixSection(c, 'remix-countdown', 'countdown')
}

export function countUpPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Анімований лічильник (нерухомий при вимкненій анімації)' : 'Animated count-up (still when reduced motion is on)', `
      <div style="display:flex;flex-wrap:wrap;gap:1.5rem;align-items:center">
        <strong style="font-size:1.75rem"><um-count-up id="cu-main" value="12840" locale="${uk ? 'uk-UA' : 'en-US'}" suffix="${uk ? ' студентів' : ' students'}"></um-count-up></strong>
        <strong style="font-size:1.75rem"><um-count-up value="98.6" decimals="1" suffix="%" disable-animation></um-count-up></strong>
        <um-button id="cu-replay" variant="flat">${uk ? 'Оновити значення' : 'Update target'}</um-button>
      </div>`),
    section('Remix', '<div id="remix-count-up" style="inline-size:100%"></div>'),
  )
  const main = c.querySelector<UmCountUp>('#cu-main')!
  c.querySelector('#cu-replay')!.addEventListener('click', () => {
    main.value = main.value === 12840 ? 24500 : 12840
  })
  return mountRemixSection(c, 'remix-count-up', 'count-up')
}

export function meterPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Використання сховища з порогами low / high / optimum' : 'Storage usage with low / high / optimum thresholds', `
      <div style="display:grid;gap:1rem;inline-size:100%">
        <um-meter label="${uk ? 'Хмарне сховище (оптимально)' : 'Cloud storage (optimum)'}" value="36" min="0" max="100" low="60" high="85" optimum="20" value-label="36 GB / 100 GB"></um-meter>
        <um-meter label="${uk ? 'Хмарне сховище (попередження)' : 'Cloud storage (warning)'}" value="76" min="0" max="100" low="60" high="85" optimum="20" value-label="76 GB / 100 GB"></um-meter>
        <um-meter label="${uk ? 'Хмарне сховище (критично)' : 'Cloud storage (critical)'}" value="94" min="0" max="100" low="60" high="85" optimum="20" value-label="94 GB / 100 GB"></um-meter>
      </div>`),
    section('Remix', '<div id="remix-meter" style="inline-size:100%"></div>'),
  )
  return mountRemixSection(c, 'remix-meter', 'meter')
}

export function statusDotPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Статуси з текстом і різною формою індикатора' : 'Statuses with visible text and distinct shapes', `
      <div style="display:flex;flex-wrap:wrap;gap:1.25rem;align-items:center">
        <um-status-dot status="online" label="${uk ? 'У мережі' : 'Online'}" pulse></um-status-dot>
        <um-status-dot status="success" label="${uk ? 'Синхронізовано' : 'Synced'}"></um-status-dot>
        <um-status-dot status="away" label="${uk ? 'Немає на місці' : 'Away'}"></um-status-dot>
        <um-status-dot status="warning" label="${uk ? 'Затримка' : 'Degraded'}"></um-status-dot>
        <um-status-dot status="busy" label="${uk ? 'Зайнято' : 'Busy'}"></um-status-dot>
        <um-status-dot status="danger" label="${uk ? 'Помилка' : 'Error'}"></um-status-dot>
        <um-status-dot status="info" label="${uk ? 'Оновлення' : 'Updating'}"></um-status-dot>
        <um-status-dot status="offline" label="${uk ? 'Не в мережі' : 'Offline'}"></um-status-dot>
      </div>`),
    section('Remix', '<div id="remix-status-dot" style="inline-size:100%"></div>'),
  )
  return mountRemixSection(c, 'remix-status-dot', 'status-dot')
}

export function reactionBarPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Інтерактивна панель реакцій із додаванням і RTL' : 'Interactive reaction bar with picker and RTL', `
      <div style="display:grid;gap:1rem">
        <um-reaction-bar id="rb-main" locale="${uk ? 'uk' : 'en'}"></um-reaction-bar>
        <div dir="rtl"><um-reaction-bar id="rb-rtl" locale="ar"></um-reaction-bar></div>
      </div>`),
    section('Remix', '<div id="remix-reaction-bar" style="inline-size:100%"></div>'),
  )
  const main = c.querySelector<UmReactionBar>('#rb-main')!
  main.defaultReactions = uk ? sampleReactionsUk : sampleReactions
  main.availableReactions = uk ? availableReactionOptionsUk : availableReactionOptions
  if (uk) main.labels = ukReactionLabels
  const rtl = c.querySelector<UmReactionBar>('#rb-rtl')!
  rtl.defaultReactions = sampleReactions
  rtl.availableReactions = availableReactionOptions
  return mountRemixSection(c, 'remix-reaction-bar', 'reaction-bar')
}

export function resultPagePreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Сторінки результату: успіх, очікування, помилка' : 'Result pages: done, waiting, and failed', `
      <div style="display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));inline-size:100%">
        <um-result-page status="success" variant="card" size="compact"
          title="${uk ? 'Оплату підтверджено' : 'Payment confirmed'}"
          description="${uk ? 'Квитанцію надіслано на вашу пошту.' : 'A receipt has been sent to your email.'}">
          <um-button color="primary" size="sm">${uk ? 'До курсів' : 'Open courses'}</um-button>
        </um-result-page>
        <um-result-page id="rp-waiting" status="waiting" variant="card" size="compact" live
          title="${uk ? 'Очікуємо підтвердження' : 'Waiting for approval'}"
          description="${uk ? 'Деканат перевіряє вашу заявку.' : 'The faculty office is reviewing your request.'}">
          <um-button id="rp-check" variant="bordered" size="sm">${uk ? 'Перевірити статус' : 'Check status'}</um-button>
        </um-result-page>
        <um-result-page status="error" variant="card" size="compact"
          title="${uk ? 'Імпорт не вдався' : 'Import failed'}"
          description="${uk ? 'Файл містить пошкоджені рядки.' : 'The file contains malformed rows.'}">
          <um-button color="danger" variant="flat" size="sm">${uk ? 'Спробувати ще раз' : 'Try again'}</um-button>
        </um-result-page>
      </div>`),
    section('Remix', '<div id="remix-result-page" style="inline-size:100%"></div>'),
  )
  const waiting = c.querySelector('#rp-waiting')!
  // The page is a live region here, so the new result is read out.
  c.querySelector('#rp-check')!.addEventListener('click', () => {
    waiting.setAttribute('status', 'success')
    waiting.setAttribute('title', uk ? 'Заявку підтверджено' : 'Request approved')
    waiting.setAttribute('description', uk ? 'Можна обирати курси.' : 'You can choose your courses now.')
  })
  return mountRemixSection(c, 'remix-result-page', 'result-page')
}

export function errorPagePreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Готові сторінки помилок 403, 404, 500 та «Немає з’єднання»' : 'Ready error pages for 403, 404, 500, and no connection', `
      <div style="display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));inline-size:100%">
        <um-error-page id="ep-403" code="403" variant="card" size="compact"><um-button size="sm" variant="bordered">${uk ? 'Запросити доступ' : 'Request access'}</um-button></um-error-page>
        <um-error-page id="ep-404" code="404" variant="card" size="compact"><um-button size="sm" color="primary">${uk ? 'На головну' : 'Go home'}</um-button></um-error-page>
        <um-error-page id="ep-500" code="500" variant="card" size="compact" reference-id="INC-8421"><um-button size="sm" variant="flat">${uk ? 'Повторити' : 'Retry'}</um-button></um-error-page>
        <um-error-page id="ep-offline" code="offline" variant="card" size="compact"><um-button size="sm" color="warning" variant="flat">${uk ? 'Спробувати ще раз' : 'Try again'}</um-button></um-error-page>
      </div>`),
    section('Remix', '<div id="remix-error-page" style="inline-size:100%"></div>'),
  )
  if (uk) {
    for (const id of ['ep-403', 'ep-404', 'ep-500', 'ep-offline']) {
      c.querySelector<UmErrorPage>(`#${id}`)!.labels = ukErrorLabels
    }
  }
  return mountRemixSection(c, 'remix-error-page', 'error-page')
}

export function settingsListPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Список налаштувань зі значенням і перемикачем у формі' : 'Settings list with values and switches inside a native form', `
      <form id="sl-form" style="display:grid;gap:0.75rem;inline-size:100%">
        <um-settings-list id="sl-main" title="${uk ? 'Сповіщення та безпека' : 'Notifications & security'}"></um-settings-list>
        <div style="display:flex;gap:0.5rem;align-items:center">
          <um-button type="submit" color="primary" size="sm">${uk ? 'Зберегти' : 'Save'}</um-button>
          <um-button type="reset" variant="bordered" size="sm">${uk ? 'Скинути' : 'Reset'}</um-button>
          <output id="sl-out" aria-live="polite" style="font-size:0.875rem"></output>
        </div>
      </form>`),
    section('Remix', '<div id="remix-settings-list" style="inline-size:100%"></div>'),
  )
  const list = c.querySelector<UmSettingsList>('#sl-main')!
  list.items = uk ? sampleSettingsItemsUk : sampleSettingsItems
  const form = c.querySelector<HTMLFormElement>('#sl-form')!
  const out = c.querySelector<HTMLOutputElement>('#sl-out')!
  form.addEventListener('submit', event => {
    event.preventDefault()
    const entries = [...new FormData(form).entries()].map(([k, v]) => `${k}=${String(v)}`)
    out.textContent = entries.length ? entries.join(', ') : (uk ? 'Усі перемикачі вимкнено' : 'All switches off')
  })
  return mountRemixSection(c, 'remix-settings-list', 'settings-list')
}

export function watermarkPreview(c: HTMLElement) {
  const uk = getLocale() === 'uk'
  c.innerHTML = showcase(
    section(uk ? 'Водяний знак поверх документа та зображення' : 'Watermark over a document and a picture', `
      <div style="display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));inline-size:100%">
        <um-watermark id="wm-doc" opacity="0.16" protect>
          <div style="padding:1.5rem;border:1px solid var(--um-divider);border-radius:var(--um-radius-large);background:var(--um-content1)">
            <h4 style="margin:0 0 0.5rem">${uk ? 'Екзаменаційний варіант №4' : 'Exam Draft #4'}</h4>
            <p style="margin:0;color:var(--um-default-600)">${uk ? 'Поверх тексту накладено неінтерактивний водяний знак. Кнопки та виділення працюють як зазвичай. Це нагадування, а не захист від копіювання.' : 'Non-interactive watermark over text. Selection and buttons underneath remain fully usable. It is a reminder, not copy protection.'}</p>
          </div>
        </um-watermark>
        <um-watermark id="wm-img" opacity="0.22">
          <img src="/avatar-demo.svg" alt="${uk ? 'Зразок зображення з водяним знаком' : 'Sample watermarked picture'}" style="display:block;inline-size:100%;max-block-size:11rem;object-fit:cover;border-radius:var(--um-radius-large)" />
        </um-watermark>
      </div>`),
    section('Remix', '<div id="remix-watermark" style="inline-size:100%"></div>'),
  )
  c.querySelector<UmWatermark>('#wm-doc')!.text = uk ? ['КОНФІДЕНЦІЙНО', 'olena@umstack.edu'] : ['CONFIDENTIAL', 'olena@umstack.edu']
  c.querySelector<UmWatermark>('#wm-img')!.text = uk ? 'UMSTACK ПРЕВ’Ю' : 'UMSTACK PREVIEW'
  return mountRemixSection(c, 'remix-watermark', 'watermark')
}
