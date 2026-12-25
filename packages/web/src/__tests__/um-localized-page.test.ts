import '../register.js'
import type { I18nConfig } from '@umstack/core'
import { localizedPage, localizedPageContract } from '../../../core/test-support/localized-page-contract.js'
import type { UmLocale } from '../elements/um-locale.js'
import type { UmSeatMap } from '../elements/um-seat-map.js'

localizedPageContract('Web', {
  mount(host, config) {
    const provider = document.createElement('um-locale') as UmLocale
    const update = (next: I18nConfig) => {
      provider.locales = next.locales
      provider.setAttribute('lang', next.locale!)
    }
    update(config)

    const { seatMap, durationField, repeatRule } = localizedPage
    const seats = document.createElement('um-seat-map') as UmSeatMap
    seats.items = seatMap.items
    seats.setAttribute('label', seatMap.label)
    seats.setAttribute('name', seatMap.name)
    const duration = document.createElement('um-duration-field')
    duration.setAttribute('default-value', durationField.defaultValue)
    const rule = document.createElement('um-repeat-rule')
    rule.setAttribute('default-value', repeatRule.defaultValue)
    rule.setAttribute('start-date', repeatRule.startDate)
    provider.append(seats, duration, rule)
    host.append(provider)
    return {
      update,
      flush: async () => { await Promise.resolve(); await Promise.resolve() },
      destroy: () => host.replaceChildren(),
    }
  },
})
